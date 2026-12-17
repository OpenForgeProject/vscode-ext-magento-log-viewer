/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as assert from 'assert';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { countLogEntries, parseLogLine } from '../helpers/logEntry';
import { countLogEntriesAsync, invalidateFileCache } from '../helpers/caching';
import { groupLogEntries } from '../providers/logGrouping';
import { LogItem } from '../logItem';

suite('Log Entry Parsing Test Suite', () => {
    const entryWithFileReferences =
        '[2025-05-27T19:42:17.646000+00:00] main.CRITICAL: Exception at /var/www/app/code/Foo/Bar.php:42 and /var/www/vendor/x/Y.php:7';
    const stackTraceLine = '#3 /var/www/html/pub/index.php:12';

    test('parseLogLine extracts level and message of an entry', () => {
        assert.deepStrictEqual(
            parseLogLine('[2025-05-27T19:42:17.646000+00:00] main.ERROR: Something failed'),
            { level: 'ERROR', message: 'Something failed' },
        );
    });

    test('parseLogLine supports entries without a channel name', () => {
        assert.deepStrictEqual(
            parseLogLine('[2025-05-28T21:13:28.751586+00:00] .Info: Broken reference: the element is missing'),
            { level: 'INFO', message: 'Broken reference: the element is missing' },
        );
    });

    test('parseLogLine takes the level from the entry head, not from file references in the message', () => {
        assert.strictEqual(parseLogLine(entryWithFileReferences)?.level, 'CRITICAL');
    });

    test('parseLogLine ignores continuation lines', () => {
        assert.strictEqual(parseLogLine(stackTraceLine), null);
        assert.strictEqual(parseLogLine('    at /var/www/app/code/Foo/Bar.php:42'), null);
        assert.strictEqual(parseLogLine(''), null);
    });

    test('countLogEntries counts every entry once', () => {
        const text = [entryWithFileReferences, stackTraceLine, '[2025-05-27T19:42:18+00:00] main.INFO: ok'].join('\n');

        assert.strictEqual(countLogEntries(text), 2);
    });

    suite('countLogEntriesAsync', () => {
        let tempDir: string;

        setup(() => {
            tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'magento-log-entries-'));
        });

        teardown(() => {
            fs.rmSync(tempDir, { recursive: true, force: true });
        });

        test('counts entries across stream chunk boundaries', async () => {
            const entryCount = 5000;
            const lines: string[] = [];
            for (let index = 0; index < entryCount; index++) {
                lines.push(`[2025-05-27T19:42:17.646000+00:00] main.INFO: entry ${index} in /var/www/File${index}.php:${index}`);
                lines.push(`#0 /var/www/vendor/frame${index}.php:${index}`);
            }
            const logFilePath = path.join(tempDir, 'system.log');
            fs.writeFileSync(logFilePath, lines.join('\n'));

            assert.strictEqual(await countLogEntriesAsync(logFilePath), entryCount);
        });

        suite('caching', () => {
            const fsModule: typeof fs = require('fs');
            const entry = (index: number) => `[2025-05-27T19:42:17.646000+00:00] main.INFO: entry ${index}\n`;
            let logFilePath: string;
            let originalCreateReadStream: typeof fs.createReadStream;
            let streamsOpened: number;

            setup(() => {
                logFilePath = path.join(tempDir, 'cached.log');
                fs.writeFileSync(logFilePath, entry(1) + entry(2));
                streamsOpened = 0;
                originalCreateReadStream = fsModule.createReadStream;
                fsModule.createReadStream = ((...args: Parameters<typeof fs.createReadStream>) => {
                    streamsOpened++;
                    return originalCreateReadStream(...args);
                }) as typeof fs.createReadStream;
            });

            teardown(() => {
                fsModule.createReadStream = originalCreateReadStream;
                invalidateFileCache(logFilePath);
            });

            test('reuses the count while the file is unchanged', async () => {
                assert.strictEqual(await countLogEntriesAsync(logFilePath), 2);
                assert.strictEqual(await countLogEntriesAsync(logFilePath), 2);

                assert.strictEqual(streamsOpened, 1);
            });

            test('counts again after the file changed', async () => {
                assert.strictEqual(await countLogEntriesAsync(logFilePath), 2);

                fs.appendFileSync(logFilePath, entry(3));

                assert.strictEqual(await countLogEntriesAsync(logFilePath), 3);
                assert.strictEqual(streamsOpened, 2);
            });

            test('shares one read between concurrent calls', async () => {
                const counts = await Promise.all(Array.from({ length: 5 }, () => countLogEntriesAsync(logFilePath)));

                assert.deepStrictEqual(counts, [2, 2, 2, 2, 2]);
                assert.strictEqual(streamsOpened, 1);
            });

            test('counts again after the file cache was invalidated', async () => {
                await countLogEntriesAsync(logFilePath);

                invalidateFileCache(logFilePath);
                await countLogEntriesAsync(logFilePath);

                assert.strictEqual(streamsOpened, 2);
            });

            test('rejects for a missing file', async () => {
                await assert.rejects(countLogEntriesAsync(path.join(tempDir, 'missing.log')));
            });
        });
    });

    test('groupLogEntries does not create levels from continuation lines', () => {
        const lines = [entryWithFileReferences, stackTraceLine];

        const levelGroups = groupLogEntries(false, () => true, lines, '/var/www/var/log/exception.log');

        assert.deepStrictEqual(levelGroups.map(group => group.label), ['CRITICAL']);
    });

    suite('entry order', () => {
        const manyEntries = Array.from(
            { length: 120 },
            (_, index) => `[2025-05-27T19:42:17.646000+00:00] main.INFO: Broken reference: entry ${index + 1}`,
        );
        const lineNumbersOf = (items: LogItem[] | undefined): number[] =>
            (items ?? []).map(item => Number(/^Line (\d+):/.exec(item.label)?.[1]));
        const ascending = Array.from({ length: 120 }, (_, index) => index + 1);

        test('lists entries in file order when they are not grouped', () => {
            const [infoGroup] = groupLogEntries(false, () => true, manyEntries, '/var/www/var/log/debug.log');

            assert.deepStrictEqual(lineNumbersOf(infoGroup.children), ascending);
        });

        test('lists entries in file order inside a topic group', () => {
            const [infoGroup] = groupLogEntries(true, () => true, manyEntries, '/var/www/var/log/debug.log');
            const [topicGroup] = infoGroup.children ?? [];

            assert.deepStrictEqual(lineNumbersOf(topicGroup.children), ascending);
        });
    });
});
