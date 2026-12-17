/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as assert from 'assert';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import * as vscode from 'vscode';
import { LogEntry, readEntriesNewestFirst } from '../agent/entryReader';
import { readEntriesForward } from '../agent/forwardReader';
import { locateLine } from '../agent/lineLocator';
import { expectedEntries, randomLogContent, summarize } from './support/logOracle';

async function collectForward(
    filePath: string,
    startOffset: number,
    options: { chunkBytes?: number; maxBytes?: number; maxContinuationLines?: number; token?: vscode.CancellationToken } = {},
): Promise<LogEntry[]> {
    const entries: LogEntry[] = [];
    for await (const entry of readEntriesForward(filePath, { startOffset, ...options })) {
        entries.push(entry);
    }
    return entries;
}

async function collectBefore(filePath: string, endOffset: number, chunkBytes?: number): Promise<LogEntry[]> {
    const entries: LogEntry[] = [];
    for await (const entry of readEntriesNewestFirst(filePath, { endOffset, chunkBytes })) {
        entries.push(entry);
    }
    return entries;
}

suite('Agent Entry Navigation Test Suite', function () {
    this.timeout(120000);

    let tempDir: string;
    let logFile: string;
    const head = (minute: number, level: string, message: string) =>
        `[2025-05-27T19:${String(minute).padStart(2, '0')}:17.646000+00:00] main.${level}: ${message}`;
    const write = (content: string) => fs.writeFileSync(logFile, content);
    const chunkSizes = [1, 2, 3, 7, 16, 64, 1000];

    setup(() => {
        tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'magento-entry-navigation-'));
        logFile = path.join(tempDir, 'system.log');
    });

    teardown(() => {
        fs.rmSync(tempDir, { recursive: true, force: true });
    });

    suite('forward reader', () => {
        test('returns entries oldest first from the start of an entry with their stack traces', async () => {
            write([head(1, 'INFO', 'first'), '#0 a', head(2, 'ERROR', 'second [] []'), '#0 b', '#1 c', head(3, 'INFO', 'third'), ''].join('\n'));

            const entries = await collectForward(logFile, 0);

            assert.deepStrictEqual(entries.map((entry) => [entry.level, entry.message, entry.continuation]), [
                ['INFO', 'first', ['#0 a']],
                ['ERROR', 'second', ['#0 b', '#1 c']],
                ['INFO', 'third', []],
            ]);
            assert.strictEqual(entries[0].offset, 0);
            assert.strictEqual(entries[1].offset, Buffer.byteLength(head(1, 'INFO', 'first') + '\n#0 a\n'));
        });

        test('reads the same entries as a plain reader for random files, start points and chunk sizes', async () => {
            for (let seed = 1; seed <= 80; seed++) {
                const content = randomLogContent(seed);
                write(content);
                const oldestFirst = expectedEntries(content).reverse();

                for (const [index, start] of oldestFirst.entries()) {
                    for (const chunkBytes of chunkSizes) {
                        const actual = (await collectForward(logFile, start.offset, { chunkBytes })).map(summarize);
                        assert.deepStrictEqual(
                            actual,
                            oldestFirst.slice(index).map(summarize),
                            `seed ${seed}, start ${start.offset}, chunk ${chunkBytes}, content ${JSON.stringify(content)}`,
                        );
                    }
                }
            }
        });

        test('keeps only the first 200 trace lines and counts the rest', async () => {
            const trace = Array.from({ length: 260 }, (_, index) => `#${index} frame`);
            write([head(1, 'ERROR', 'deep'), ...trace, head(2, 'INFO', 'next'), ''].join('\n'));

            const [deep] = await collectForward(logFile, 0);

            assert.strictEqual(deep.continuation.length, 200);
            assert.strictEqual(deep.continuation[0], '#0 frame');
            assert.strictEqual(deep.continuation[199], '#199 frame');
            assert.strictEqual(deep.droppedContinuationLines, 60);
        });

        test('keeps as many trace lines as the caller asks for', async () => {
            const trace = Array.from({ length: 260 }, (_, index) => `#${index} frame`);
            write([head(1, 'ERROR', 'deep'), ...trace, head(2, 'INFO', 'next'), ''].join('\n'));

            const [deep] = await collectForward(logFile, 0, { maxContinuationLines: 250 });

            assert.strictEqual(deep.continuation.length, 250);
            assert.strictEqual(deep.droppedContinuationLines, 10);
        });

        test('shortens very long lines and marks the entry', async () => {
            write([head(1, 'ERROR', 'x'.repeat(2 * 1024 * 1024)), head(2, 'INFO', 'after'), ''].join('\n'));

            const [huge, after] = await collectForward(logFile, 0);

            assert.strictEqual(huge.messageTruncated, true);
            assert.ok(huge.message.length <= 1024 * 1024);
            assert.strictEqual(after.message, 'after');
            assert.strictEqual(after.messageTruncated, false);
        });

        test('handles CRLF line endings and a last line without a line break', async () => {
            write(`${head(1, 'INFO', 'one')}\r\n#0 a\r\n${head(2, 'INFO', 'two')}`);

            const entries = await collectForward(logFile, 0);

            assert.deepStrictEqual(entries.map((entry) => [entry.message, entry.continuation]), [['one', ['#0 a']], ['two', []]]);
        });

        test('ignores text before the first entry it starts at', async () => {
            write(['orphan', head(1, 'INFO', 'only'), ''].join('\n'));
            assert.deepStrictEqual((await collectForward(logFile, 0)).map((entry) => entry.message), ['only']);
        });

        test('stops after maxBytes so one endless entry cannot read a whole file', async () => {
            write([head(1, 'ERROR', 'endless'), ...Array.from({ length: 5000 }, (_, index) => `#${index} ${'f'.repeat(200)}`), ''].join('\n'));

            const [entry] = await collectForward(logFile, 0, { maxBytes: 64 * 1024, chunkBytes: 4096 });

            assert.ok(entry.continuation.length > 0 && entry.continuation.length < 400);
        });

        test('throws a cancellation error when the token is cancelled', async () => {
            write([head(1, 'INFO', 'one'), ''].join('\n'));
            const source = new vscode.CancellationTokenSource();
            source.cancel();
            await assert.rejects(collectForward(logFile, 0, { token: source.token }), vscode.CancellationError);
        });
    });

    suite('reading backwards from an offset', () => {
        test('returns only the entries before the offset, newest first', async () => {
            const lines = [head(1, 'INFO', 'one'), '#0 a', head(2, 'INFO', 'two'), head(3, 'INFO', 'three'), ''];
            write(lines.join('\n'));
            const threeOffset = Buffer.byteLength(lines.slice(0, 3).join('\n') + '\n');

            const entries = await collectBefore(logFile, threeOffset);

            assert.deepStrictEqual(entries.map((entry) => [entry.message, entry.continuation]), [['two', []], ['one', ['#0 a']]]);
        });

        test('matches a plain reader for random files, split points and chunk sizes', async () => {
            for (let seed = 1; seed <= 60; seed++) {
                const content = randomLogContent(seed);
                write(content);
                const newestFirst = expectedEntries(content);

                for (const [index, boundary] of newestFirst.entries()) {
                    for (const chunkBytes of chunkSizes) {
                        const actual = (await collectBefore(logFile, boundary.offset, chunkBytes)).map(summarize);
                        assert.deepStrictEqual(
                            actual,
                            newestFirst.slice(index + 1).map(summarize),
                            `seed ${seed}, end ${boundary.offset}, chunk ${chunkBytes}, content ${JSON.stringify(content)}`,
                        );
                    }
                }
            }
        });

        test('an offset at or beyond the end of the file reads the whole file', async () => {
            write([head(1, 'INFO', 'one'), head(2, 'INFO', 'two'), ''].join('\n'));
            assert.strictEqual((await collectBefore(logFile, 1_000_000)).length, 2);
        });

        test('an offset of zero returns nothing', async () => {
            write([head(1, 'INFO', 'one'), ''].join('\n'));
            assert.deepStrictEqual(await collectBefore(logFile, 0), []);
        });
    });

    suite('locating a line', () => {
        test('finds the byte offset and the text of every line, and the line count beyond the end', async () => {
            for (let seed = 1; seed <= 60; seed++) {
                const content = randomLogContent(seed);
                write(content);
                const rawLines = content.split('\n');
                if (content.endsWith('\n')) {
                    rawLines.pop();
                }

                let offset = 0;
                for (const [index, rawLine] of rawLines.entries()) {
                    const location = await locateLine(logFile, index + 1);
                    assert.deepStrictEqual(
                        location,
                        { found: true, offset, text: rawLine.replace(/\r$/, '') },
                        `seed ${seed}, line ${index + 1}, content ${JSON.stringify(content)}`,
                    );
                    offset += Buffer.byteLength(rawLine) + 1;
                }

                for (const beyond of [rawLines.length + 1, rawLines.length + 7]) {
                    assert.deepStrictEqual(await locateLine(logFile, beyond), { found: false, lineCount: rawLines.length }, `seed ${seed}, line ${beyond}`);
                }
            }
        });

        test('works across the internal chunk boundary of a larger file', async () => {
            const lines = Array.from({ length: 12000 }, (_, index) => `line ${index + 1} ${'x'.repeat(40)}`);
            write(lines.join('\n') + '\n');
            const offsetOf = (line: number) => Buffer.byteLength(lines.slice(0, line - 1).join('\n') + (line > 1 ? '\n' : ''));

            for (const line of [1, 2, 4000, 5461, 5462, 11999, 12000]) {
                const location = await locateLine(logFile, line);
                assert.deepStrictEqual(location, { found: true, offset: offsetOf(line), text: lines[line - 1] }, `line ${line}`);
            }
            assert.deepStrictEqual(await locateLine(logFile, 12001), { found: false, lineCount: 12000 });
        });

        test('handles an empty file and a file that is a single line break', async () => {
            write('');
            assert.deepStrictEqual(await locateLine(logFile, 1), { found: false, lineCount: 0 });
            assert.deepStrictEqual(await locateLine(logFile, 5), { found: false, lineCount: 0 });
            write('\n');
            assert.deepStrictEqual(await locateLine(logFile, 1), { found: true, offset: 0, text: '' });
            assert.deepStrictEqual(await locateLine(logFile, 2), { found: false, lineCount: 1 });
        });

        test('returns only the beginning of a very long line', async () => {
            write('a'.repeat(100000) + '\nnext\n');
            const location = await locateLine(logFile, 1);
            assert.ok(location.found && location.text.length === 8192);
        });

        test('throws a cancellation error when the token is cancelled', async () => {
            write('one\ntwo\nthree\n');
            const source = new vscode.CancellationTokenSource();
            source.cancel();
            await assert.rejects(locateLine(logFile, 3, source.token), vscode.CancellationError);
        });
    });
});
