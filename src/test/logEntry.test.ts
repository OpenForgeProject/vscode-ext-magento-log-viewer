/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as assert from 'assert';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { countLogEntries, parseLogLine } from '../helpers/logEntry';
import { countLogEntriesAsync } from '../helpers/caching';
import { groupLogEntries } from '../providers/logGrouping';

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
    });

    test('groupLogEntries does not create levels from continuation lines', () => {
        const lines = [entryWithFileReferences, stackTraceLine];

        const levelGroups = groupLogEntries(false, () => true, lines, '/var/www/var/log/exception.log');

        assert.deepStrictEqual(levelGroups.map(group => group.label), ['CRITICAL']);
    });
});
