/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as assert from 'assert';
import * as fs from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';
import { AgentToolError } from '../agent/errors';
import { MAX_RESULT_CHARS } from '../agent/toolResult';
import { GetLogEntryTool } from '../agent/tools/getLogEntry';
import { SearchLogEntriesTool } from '../agent/tools/searchLogEntries';
import {
    createMagentoRoot,
    createTestEnvironment,
    invokeToolText,
    plainText,
    removeDirectory,
    TestEnvironment,
} from './support/agentEnvironment';
import { buildLog, logEntryText } from './support/logFixtures';

interface Shown {
    line?: number;
    time: string;
    level: string;
    channel: string;
    message: string;
    messageTruncated?: boolean;
    traceLineCount?: number;
    trace?: string[];
    traceLinesNotShown?: number;
}

interface EntryResult {
    file: string;
    requestedLine: number;
    entry: Shown;
    entriesBefore: Shown[];
    entriesAfter: Shown[];
    maskedValues?: number;
    notice: string;
    hint: string;
}

suite('Agent Get Log Entry Tool Test Suite', () => {
    let root: string;
    let environment: TestEnvironment;
    let tool: GetLogEntryTool;

    const logPath = (name: string) => path.join(root, 'var', 'log', name);
    const writeLog = (name: string, content: string) => fs.writeFileSync(logPath(name), content);
    const getEntry = async (input: object): Promise<EntryResult> => JSON.parse(await invokeToolText(tool, input));
    const failsWith = (input: object, pattern: RegExp) =>
        assert.rejects(getEntry(input), (error: Error) => error instanceof AgentToolError && pattern.test(error.message));

    const standardLog = () => buildLog([
        { level: 'INFO', message: 'm1' },
        { level: 'INFO', message: 'm2', trace: ['t2a'] },
        { level: 'WARNING', message: 'm3' },
        { level: 'ERROR', message: 'm4', channel: 'checkout', trace: ['#0 /app/Order.php(10): place()', '#1 /app/Cart.php(20): submit()', '#2 {main}'] },
        { level: 'INFO', message: 'm5', trace: ['t5a', 't5b'] },
        { level: 'INFO', message: 'm6' },
    ]);
    const lineOf = (content: string, message: string) => content.split('\n').findIndex((text) => text.includes(`: ${message} `)) + 1;

    setup(() => {
        root = createMagentoRoot('agent-entry-');
        environment = createTestEnvironment(root);
        tool = new GetLogEntryTool(environment);
    });

    teardown(() => removeDirectory(root));

    test('returns the whole entry with its stack trace and the entries around it', async () => {
        const content = standardLog();
        writeLog('system.log', content);

        const result = await getEntry({ file: 'system.log', line: lineOf(content, 'm4') });

        assert.strictEqual(result.file, 'system.log');
        assert.strictEqual(result.entry.message, 'm4');
        assert.strictEqual(result.entry.level, 'ERROR');
        assert.strictEqual(result.entry.channel, 'checkout');
        assert.strictEqual(result.entry.line, lineOf(content, 'm4'));
        assert.deepStrictEqual(result.entry.trace, ['#0 /app/Order.php(10): place()', '#1 /app/Cart.php(20): submit()', '#2 {main}']);
        assert.strictEqual(result.entry.traceLineCount, 3);
        assert.deepStrictEqual(result.entriesBefore.map((entry) => entry.message), ['m2', 'm3']);
        assert.deepStrictEqual(result.entriesAfter.map((entry) => entry.message), ['m5']);
        assert.ok(result.notice.includes('untrusted'));
    });

    test('any line inside the entry selects it', async () => {
        const content = standardLog();
        writeLog('system.log', content);
        const first = lineOf(content, 'm4');

        for (const line of [first, first + 1, first + 2, first + 3]) {
            const result = await getEntry({ file: 'system.log', line });
            assert.strictEqual(result.entry.message, 'm4', `line ${line}`);
            assert.strictEqual(result.entry.line, first, `line ${line}`);
            assert.strictEqual(result.requestedLine, line);
        }
    });

    test('context entries are short, in file order and numbered', async () => {
        const content = standardLog();
        writeLog('system.log', content);

        const result = await getEntry({ file: 'system.log', line: lineOf(content, 'm4'), entriesBefore: 3, entriesAfter: 2 });

        assert.deepStrictEqual(result.entriesBefore.map((entry) => entry.message), ['m1', 'm2', 'm3']);
        assert.deepStrictEqual(result.entriesAfter.map((entry) => entry.message), ['m5', 'm6']);
        assert.deepStrictEqual(result.entriesBefore.map((entry) => entry.line), ['m1', 'm2', 'm3'].map((message) => lineOf(content, message)));
        assert.deepStrictEqual(result.entriesAfter.map((entry) => entry.line), ['m5', 'm6'].map((message) => lineOf(content, message)));
        assert.strictEqual(result.entriesBefore[1].trace, undefined);
        assert.strictEqual(result.entriesBefore[1].traceLineCount, 1);
    });

    test('has no entries before the first entry and none after the last', async () => {
        const content = standardLog();
        writeLog('system.log', content);

        const first = await getEntry({ file: 'system.log', line: 1, entriesBefore: 5 });
        const last = await getEntry({ file: 'system.log', line: lineOf(content, 'm6'), entriesAfter: 5 });

        assert.deepStrictEqual(first.entriesBefore, []);
        assert.strictEqual(first.entry.message, 'm1');
        assert.deepStrictEqual(last.entriesAfter, []);
        assert.strictEqual(last.entry.message, 'm6');
    });

    test('can leave the context out', async () => {
        const content = standardLog();
        writeLog('system.log', content);
        const result = await getEntry({ file: 'system.log', line: lineOf(content, 'm4'), entriesBefore: 0, entriesAfter: 0 });
        assert.deepStrictEqual([result.entriesBefore, result.entriesAfter], [[], []]);
    });

    test('limits the stack trace to traceLines and says how much is not shown', async () => {
        const content = standardLog();
        writeLog('system.log', content);

        const result = await getEntry({ file: 'system.log', line: lineOf(content, 'm4'), traceLines: 1 });

        assert.deepStrictEqual(result.entry.trace, ['#0 /app/Order.php(10): place()']);
        assert.strictEqual(result.entry.traceLineCount, 3);
        assert.strictEqual(result.entry.traceLinesNotShown, 2);
        assert.strictEqual((await getEntry({ file: 'system.log', line: lineOf(content, 'm4'), traceLines: 0 })).entry.trace, undefined);
    });

    test('returns every trace line that was asked for, up to 300, and counts the rest', async () => {
        writeLog('system.log', buildLog([
            { level: 'ERROR', message: 'deep', trace: Array.from({ length: 260 }, (_, index) => `#${index} f`) },
            { level: 'ERROR', message: 'deeper', trace: Array.from({ length: 350 }, (_, index) => `#${index} f`) },
        ]));

        const deep = await getEntry({ file: 'system.log', line: 1, traceLines: 300 });
        const deeper = await getEntry({ file: 'system.log', line: 262, traceLines: 300 });

        assert.strictEqual(deep.entry.message, 'deep');
        assert.strictEqual(deep.entry.traceLineCount, 260);
        assert.strictEqual(deep.entry.trace?.length, 260);
        assert.strictEqual(deep.entry.traceLinesNotShown, undefined);
        assert.strictEqual(deeper.entry.message, 'deeper');
        assert.strictEqual(deeper.entry.traceLineCount, 350);
        assert.strictEqual(deeper.entry.trace?.length, 300);
        assert.strictEqual(deeper.entry.traceLinesNotShown, 50);
    });

    test('keeps a huge entry within the size budget', async () => {
        const trace = Array.from({ length: 300 }, (_, index) => `#${index} ${'/very/long/path/'.repeat(40)}`);
        writeLog('system.log', buildLog([
            { level: 'ERROR', message: 'before' },
            { level: 'ERROR', message: 'm'.repeat(10000), trace },
            { level: 'ERROR', message: 'after' },
        ]));

        const text = await invokeToolText(tool, { file: 'system.log', line: 2, traceLines: 300, maxMessageChars: 6000, entriesBefore: 10, entriesAfter: 10 });
        const result = JSON.parse(text) as EntryResult;

        assert.ok(text.length <= MAX_RESULT_CHARS, `length ${text.length}`);
        assert.ok(result.entry.trace!.length < 300);
        assert.ok(result.entry.traceLinesNotShown! > 0);
        assert.strictEqual(result.entry.messageTruncated, true);
    });

    test('cuts a long message at maxMessageChars', async () => {
        writeLog('system.log', buildLog([{ level: 'ERROR', message: 'z'.repeat(5000) }]));
        const result = await getEntry({ file: 'system.log', line: 1, maxMessageChars: 100 });
        assert.strictEqual(result.entry.message, `${'z'.repeat(100)}...`);
        assert.strictEqual(result.entry.messageTruncated, true);
    });

    test('masks sensitive values in the entry, its trace and the neighbouring entries', async () => {
        const content = buildLog([
            { level: 'INFO', message: 'user jane.doe@example.com logged in' },
            { level: 'ERROR', message: 'Auth failed password=hunter2', trace: ['#0 connect(mysql://magento:s3cr3t@db/shop)'] },
            { level: 'INFO', message: 'retry with token=abcdef123456' },
        ]);
        writeLog('system.log', content);

        const result = await getEntry({ file: 'system.log', line: 2 });
        const text = JSON.stringify(result);

        ['jane.doe@example.com', 'hunter2', 's3cr3t', 'abcdef123456'].forEach((secret) => assert.ok(!text.includes(secret), secret));
        assert.strictEqual(result.maskedValues, 4);
    });

    test('shows the text as it is in the file when the user turned masking off', async () => {
        environment.current.redactSensitiveData = false;
        writeLog('system.log', buildLog([{ level: 'ERROR', message: 'password=hunter2' }]));

        const result = await getEntry({ file: 'system.log', line: 1 });

        assert.ok(result.entry.message.includes('hunter2'));
        assert.strictEqual(result.maskedValues, undefined);
    });

    test('reads files with CRLF line endings and no final line break', async () => {
        writeLog('system.log', logEntryText('INFO', 'one', { trace: ['t1'] }).replace(/\n/g, '\r\n') + logEntryText('ERROR', 'two').replace(/\n$/, '').replace(/\n/g, '\r\n'));

        const result = await getEntry({ file: 'system.log', line: 3 });

        assert.strictEqual(result.entry.message, 'two');
        assert.deepStrictEqual(result.entriesBefore.map((entry) => entry.message), ['one']);
        assert.deepStrictEqual(result.entriesBefore[0].traceLineCount, 1);
    });

    test('finds the entry for every line number that a search returns', async () => {
        const content = standardLog();
        writeLog('system.log', content);
        const search = new SearchLogEntriesTool(environment);
        const found = JSON.parse(await invokeToolText(search, { traceLines: 0 })) as { entries: Array<{ line: number; message: string }> };

        assert.strictEqual(found.entries.length, 6);
        for (const hit of found.entries) {
            const result = await getEntry({ file: 'system.log', line: hit.line });
            assert.strictEqual(result.entry.message, hit.message);
            assert.strictEqual(result.entry.line, hit.line);
        }
    });

    suite('errors the model can act on', () => {
        setup(() => writeLog('system.log', standardLog()));

        test('line and file are required', async () => {
            await failsWith({ file: 'system.log' }, /"line" is required/);
            await failsWith({ line: 1 }, /"file" is required/);
        });

        test('line has to be a whole number of at least 1', async () => {
            await failsWith({ file: 'system.log', line: 0 }, /between 1 and/);
            await failsWith({ file: 'system.log', line: 1.5 }, /whole number/);
            await failsWith({ file: 'system.log', line: '3' }, /whole number/);
        });

        test('a line beyond the end names the number of lines', async () => {
            const lines = standardLog().split('\n').length - 1;
            await failsWith({ file: 'system.log', line: lines + 1 }, new RegExp(`has ${lines} lines`));
            await failsWith({ file: 'system.log', line: 5000 }, /does not exist/);
        });

        test('unknown file, archive and path traversal', async () => {
            await failsWith({ file: 'nope.log', line: 1 }, /Available log files: system\.log/);
            await failsWith({ file: 'system.log.gz', line: 1 }, /compressed archive/);
            await failsWith({ file: '../../etc/passwd', line: 1 }, /Invalid log file name/);
        });

        test('other numbers are refused', async () => {
            await failsWith({ file: 'system.log', line: 1, entriesBefore: 11 }, /between 0 and 10/);
            await failsWith({ file: 'system.log', line: 1, traceLines: 301 }, /between 0 and 300/);
            await failsWith({ file: 'system.log', line: 1, maxMessageChars: 6001 }, /between 50 and 6000/);
        });

        test('a line that belongs to no entry is explained', async () => {
            writeLog('system.log', `orphan text\nmore orphan text\n${logEntryText('INFO', 'real')}`);
            await failsWith({ file: 'system.log', line: 2 }, /not part of a log entry/);
        });

        test('a file that is too large to address by line number', async function () {
            if (process.platform === 'win32') {
                this.skip();
            }
            const bigLog = logPath('big.log');
            fs.writeFileSync(bigLog, '');
            fs.truncateSync(bigLog, 600 * 1024 * 1024);
            await failsWith({ file: 'big.log', line: 1 }, /too large to address by line number/);
        });
    });

    test('stops when the call is cancelled', async () => {
        writeLog('system.log', standardLog());
        const source = new vscode.CancellationTokenSource();
        source.cancel();
        await assert.rejects(invokeToolText(tool, { file: 'system.log', line: 1 }, source.token), vscode.CancellationError);
    });

    test('asks for confirmation and names the file and the line', () => {
        const prepared = tool.prepareInvocation({ input: { file: 'exception.log', line: 42 } }) as vscode.PreparedToolInvocation;
        const message = plainText(prepared.confirmationMessages?.message as vscode.MarkdownString);

        assert.ok(message.includes('line 42 of "exception.log"'));
        assert.ok(message.includes('stack trace'));
    });
});
