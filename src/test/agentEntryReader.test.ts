/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as assert from 'assert';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import * as vscode from 'vscode';
import { LogEntry, findLineNumbers, readEntriesNewestFirst, stripEmptyContext } from '../agent/entryReader';
import { parseLogEntryHead } from '../helpers/logEntry';

interface ExpectedEntry {
    offset: number;
    level: string;
    message: string;
    continuation: string[];
    line: number;
}

/** A forward reader that shares no code with the backward reader under test. */
function expectedEntries(content: string): ExpectedEntry[] {
    const lines = content.split('\n');
    if (content.endsWith('\n')) {
        lines.pop();
    }

    const entries: ExpectedEntry[] = [];
    let offset = 0;
    lines.forEach((rawLine, index) => {
        const text = rawLine.endsWith('\r') ? rawLine.slice(0, -1) : rawLine;
        const head = parseLogEntryHead(text);
        if (head) {
            entries.push({ offset, level: head.level, message: stripEmptyContext(head.message), continuation: [], line: index + 1 });
        } else if (entries.length > 0) {
            entries[entries.length - 1].continuation.push(text);
        }
        offset += Buffer.byteLength(rawLine) + 1;
    });

    return entries.reverse();
}

function summarize(entry: { offset: number; level: string; message: string; continuation: string[] }) {
    return { offset: entry.offset, level: entry.level, message: entry.message, continuation: entry.continuation };
}

async function collect(
    filePath: string,
    options?: { chunkBytes?: number; token?: vscode.CancellationToken },
    limit = Number.POSITIVE_INFINITY,
): Promise<LogEntry[]> {
    const entries: LogEntry[] = [];
    for await (const entry of readEntriesNewestFirst(filePath, options)) {
        entries.push(entry);
        if (entries.length >= limit) {
            break;
        }
    }
    return entries;
}

function randomLogContent(seed: number): string {
    let state = seed;
    const next = (max: number) => {
        state = (state * 1103515245 + 12345) & 0x7fffffff;
        return state % max;
    };
    const levels = ['DEBUG', 'INFO', 'WARNING', 'ERROR', 'CRITICAL'];
    const texts = ['plain message', 'Datenbank ü€😀 fehlgeschlagen', 'json {"a":"b"} []', 'x'.repeat(next(120))];
    const lineEnding = next(3) === 0 ? '\r\n' : '\n';
    const lines: string[] = [];
    for (let index = next(3); index > 0; index--) {
        lines.push(`orphan line ${index}`);
    }
    for (let entry = next(12) + 1; entry > 0; entry--) {
        lines.push(`[2025-05-27T19:${10 + next(40)}:17.646000+00:00] main.${levels[next(5)]}: ${texts[next(4)]}`);
        for (let extra = next(5); extra > 0; extra--) {
            lines.push(next(4) === 0 ? '' : `#${extra} /var/www/ü/File${next(99)}.php(${next(500)}): call()`);
        }
    }
    return lines.join(lineEnding) + (next(2) === 0 ? lineEnding : '');
}

suite('Agent Entry Reader Test Suite', function () {
    this.timeout(60000);

    let tempDir: string;
    let logFile: string;
    const head = (minute: number, level: string, message: string) =>
        `[2025-05-27T19:${String(minute).padStart(2, '0')}:17.646000+00:00] main.${level}: ${message}`;
    const write = (content: string) => fs.writeFileSync(logFile, content);

    setup(() => {
        tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'magento-entry-reader-'));
        logFile = path.join(tempDir, 'system.log');
    });

    teardown(() => {
        fs.rmSync(tempDir, { recursive: true, force: true });
    });

    suite('reading', () => {
        test('returns the newest entry first with its parsed head', async () => {
            write([head(1, 'INFO', 'first'), head(2, 'ERROR', 'second {"a":1} []'), ''].join('\n'));

            const entries = await collect(logFile);

            assert.deepStrictEqual(entries.map(entry => [entry.level, entry.message]), [['ERROR', 'second {"a":1}'], ['INFO', 'first']]);
            assert.strictEqual(entries[0].channel, 'main');
            assert.strictEqual(entries[0].timestampMs, Date.parse('2025-05-27T19:02:17.646+00:00'));
        });

        test('drops the empty context that Monolog appends but keeps context with content', () => {
            assert.strictEqual(stripEmptyContext('Order failed [] []'), 'Order failed');
            assert.strictEqual(stripEmptyContext('Order failed {} []'), 'Order failed');
            assert.strictEqual(stripEmptyContext('Order failed []'), 'Order failed');
            assert.strictEqual(stripEmptyContext('Order failed {"id":1} []'), 'Order failed {"id":1}');
            assert.strictEqual(stripEmptyContext('Order failed {"id":1} {"user":2}'), 'Order failed {"id":1} {"user":2}');
            assert.strictEqual(stripEmptyContext('list [1] of []x'), 'list [1] of []x');
            assert.strictEqual(stripEmptyContext('no context'), 'no context');
            assert.strictEqual(stripEmptyContext(''), '');
        });

        test('strips the empty context quickly from huge whitespace runs', () => {
            const started = Date.now();
            [' '.repeat(1_000_000), ' [] '.repeat(200_000), 'x' + ' '.repeat(1_000_000) + 'x'].forEach(text => stripEmptyContext(text));
            assert.ok(Date.now() - started < 1000);
        });

        test('attaches stack trace lines to their entry', async () => {
            write([head(1, 'INFO', 'before'), head(2, 'CRITICAL', 'failed'), '[stacktrace]', '#0 /var/www/a.php(1): run()', '#1 {main}', head(3, 'INFO', 'after')].join('\n'));

            const [, failed] = await collect(logFile);

            assert.deepStrictEqual(failed.continuation, ['[stacktrace]', '#0 /var/www/a.php(1): run()', '#1 {main}']);
        });

        test('has no timestamp value for text that is not a date', async () => {
            write('[not a date] main.INFO: text\n');

            assert.strictEqual((await collect(logFile))[0].timestampMs, undefined);
        });

        test('returns no entries for an empty file, a file without entries and orphan lines only', async () => {
            write('');
            assert.deepStrictEqual(await collect(logFile), []);
            write('just text\nmore text\n');
            assert.deepStrictEqual(await collect(logFile), []);
        });

        test('ignores lines before the first entry', async () => {
            write(['stray line', head(1, 'INFO', 'only')].join('\n'));

            assert.deepStrictEqual((await collect(logFile)).map(entry => entry.message), ['only']);
        });

        test('reads an entry whose last line has no line break', async () => {
            write(`${head(1, 'INFO', 'one')}\n${head(2, 'INFO', 'two')}`);

            assert.deepStrictEqual((await collect(logFile)).map(entry => entry.message), ['two', 'one']);
        });

        test('reads Windows line endings without carriage returns in the text', async () => {
            write(`${head(1, 'INFO', 'one')}\r\n#0 trace\r\n${head(2, 'INFO', 'two')}\r\n`);

            const [two, one] = await collect(logFile);

            assert.strictEqual(two.message, 'two');
            assert.deepStrictEqual(one.continuation, ['#0 trace']);
        });
    });

    suite('against a forward reader', () => {
        const chunkSizes = [1, 2, 3, 7, 16, 64, 1000];

        test('finds the same entries for random files at every chunk size', async () => {
            for (let seed = 1; seed <= 120; seed++) {
                const content = randomLogContent(seed);
                write(content);
                const expected = expectedEntries(content);

                for (const chunkBytes of chunkSizes) {
                    const actual = (await collect(logFile, { chunkBytes })).map(summarize);
                    assert.deepStrictEqual(
                        actual,
                        expected.map(summarize),
                        `seed ${seed}, chunk ${chunkBytes}, content ${JSON.stringify(content)}`,
                    );
                }
            }
        });
    });

    suite('limits', () => {
        test('stops reading when the caller stops iterating', async () => {
            const entry = head(1, 'INFO', 'filler '.repeat(10));
            write(Array.from({ length: 40000 }, () => entry).join('\n') + '\n');
            const fsPromises = require('fs').promises;
            const originalOpen = fsPromises.open;
            let reads = 0;
            fsPromises.open = async (...args: unknown[]) => {
                const handle = await originalOpen.apply(fsPromises, args);
                const read = handle.read.bind(handle);
                handle.read = (...readArgs: unknown[]) => {
                    reads++;
                    return read(...readArgs);
                };
                return handle;
            };

            try {
                await collect(logFile, { chunkBytes: 64 * 1024 }, 1);
                const readsForOneEntry = reads;
                reads = 0;
                await collect(logFile, { chunkBytes: 64 * 1024 });

                assert.ok(readsForOneEntry <= 2, `Reading one entry took ${readsForOneEntry} reads`);
                assert.ok(reads > 20, `Reading everything took only ${reads} reads`);
            } finally {
                fsPromises.open = originalOpen;
            }
        });

        test('keeps the first lines of a very long stack trace and counts the dropped ones', async () => {
            const trace = Array.from({ length: 500 }, (_, index) => `#${index} /var/www/File.php(${index}): call()`);
            write([head(1, 'CRITICAL', 'deep'), ...trace, head(2, 'INFO', 'next')].join('\n'));

            const [, deep] = await collect(logFile);

            assert.strictEqual(deep.continuation.length, 200);
            assert.strictEqual(deep.continuation[0], trace[0]);
            assert.strictEqual(deep.continuation[199], trace[199]);
            assert.strictEqual(deep.droppedContinuationLines, 300);
        });

        test('shortens very long continuation lines', async () => {
            write([head(1, 'ERROR', 'blob'), 'y'.repeat(50000)].join('\n'));

            const [blob] = await collect(logFile);

            assert.strictEqual(blob.continuation[0].length, 2000);
        });

        test('keeps only the beginning of a line that is longer than one megabyte', async () => {
            write([head(1, 'INFO', 'older'), head(2, 'ERROR', 'z'.repeat(5 * 1024 * 1024)), head(3, 'INFO', 'newer')].join('\n') + '\n');

            const [newer, huge, older] = await collect(logFile, { chunkBytes: 64 * 1024 });

            assert.strictEqual(newer.message, 'newer');
            assert.strictEqual(huge.messageTruncated, true);
            assert.strictEqual(huge.message.length, 1024 * 1024 - head(2, 'ERROR', '').length);
            assert.strictEqual(older.message, 'older');
            assert.strictEqual(older.messageTruncated, false);
        });

        test('stops with a cancellation error when the token is cancelled', async () => {
            write(head(1, 'INFO', 'text') + '\n');
            const source = new vscode.CancellationTokenSource();
            source.cancel();

            await assert.rejects(collect(logFile, { token: source.token }), vscode.CancellationError);
        });
    });

    suite('findLineNumbers', () => {
        test('numbers the lines of entries across chunk boundaries', async () => {
            const content = Array.from({ length: 12000 }, (_, index) =>
                index % 7 === 0 ? `#${index} trace line` : head(index % 60, 'INFO', `entry ${index} ü€`)).join('\n') + '\n';
            write(content);
            const entries = await collect(logFile);

            const lineNumbers = await findLineNumbers(logFile, entries.map(entry => entry.offset));

            const expected = expectedEntries(content);
            assert.strictEqual(lineNumbers.size, expected.length);
            expected.forEach(entry => assert.strictEqual(lineNumbers.get(entry.offset), entry.line));
        });

        test('leaves out offsets behind the end of the file and accepts duplicates', async () => {
            write(`${head(1, 'INFO', 'one')}\n${head(2, 'INFO', 'two')}\n`);
            const secondOffset = Buffer.byteLength(`${head(1, 'INFO', 'one')}\n`);

            const lineNumbers = await findLineNumbers(logFile, [secondOffset, secondOffset, 100000]);

            assert.deepStrictEqual([...lineNumbers.entries()], [[secondOffset, 2]]);
        });

        test('returns nothing for no offsets', async () => {
            write(head(1, 'INFO', 'one'));

            assert.strictEqual((await findLineNumbers(logFile, [])).size, 0);
        });
    });
});
