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
import { ListReportsTool } from '../agent/tools/listReports';
import { ReadReportTool } from '../agent/tools/readReport';
import {
    createMagentoRoot,
    createTestEnvironment,
    invokeToolText,
    plainText,
    removeDirectory,
    TestEnvironment,
} from './support/agentEnvironment';

interface ListedReport {
    path: string;
    modified: string;
    size: string;
    title?: string;
    url?: string;
}

interface Listing {
    directory: string;
    returned: number;
    reports: ListedReport[];
    omittedBySize: number;
    listingTruncated: boolean;
    incomplete: boolean;
    maskedValues?: number;
    notice: string;
    hint: string;
}

interface ReadResult {
    path: string;
    modified: string;
    size: string;
    format: string;
    message?: string;
    url?: string;
    scriptName?: string;
    reportId?: string;
    traceLineCount?: number;
    trace?: string[];
    traceLinesNotShown?: number;
    otherFields?: string[];
    text?: string;
    maskedValues?: number;
    notice: string;
    hint: string;
}

suite('Agent Report Tools Test Suite', () => {
    let root: string;
    let environment: TestEnvironment;

    const reportDirectory = () => path.join(root, 'var', 'report');
    const writeReport = (relativePath: string, content: object | string, modified = '2025-05-27T10:00:00Z') => {
        const filePath = path.join(reportDirectory(), relativePath);
        fs.mkdirSync(path.dirname(filePath), { recursive: true });
        fs.writeFileSync(filePath, typeof content === 'string' ? content : JSON.stringify(content));
        fs.utimesSync(filePath, new Date(modified), new Date(modified));
    };
    const exception = (message: string, url = '/checkout/cart/', trace = '#0 /app/A.php(1): run()\n#1 {main}') => ({
        '0': message,
        '1': trace,
        url,
        script_name: '/index.php',
    });

    setup(() => {
        root = createMagentoRoot('agent-reports-');
        environment = createTestEnvironment(root);
    });

    teardown(() => removeDirectory(root));

    suite('list reports', () => {
        let tool: ListReportsTool;
        const list = async (input: object = {}): Promise<Listing> => JSON.parse(await invokeToolText(tool, input));
        const paths = async (input: object = {}) => (await list(input)).reports.map((report) => report.path);

        setup(() => {
            tool = new ListReportsTool(environment);
        });

        test('lists reports newest first with message, request and size', async () => {
            writeReport('111', exception('Payment gateway down'), '2025-05-27T09:00:00Z');
            writeReport('222', exception('Cart is empty', '/checkout/'), '2025-05-27T11:00:00Z');

            const listing = await list();

            assert.deepStrictEqual(listing.reports.map((report) => report.path), ['222', '111']);
            assert.strictEqual(listing.reports[0].title, 'Cart is empty');
            assert.strictEqual(listing.reports[0].url, '/checkout/');
            assert.strictEqual(listing.reports[0].modified, '2025-05-27T11:00:00.000Z');
            assert.ok(/^\d+(\.\d)? (B|KB)$/.test(listing.reports[0].size));
            assert.strictEqual(listing.directory, 'var/report');
            assert.ok(listing.notice.includes('untrusted'));
            assert.ok(listing.hint.includes('magento-log-viewer_readReport'));
        });

        test('includes reports in subdirectories and reports that are plain text', async () => {
            writeReport('api/333', 'Fatal: out of memory\nmore', '2025-05-27T10:00:00Z');
            writeReport('444', exception('boom'), '2025-05-27T09:00:00Z');

            const listing = await list();

            assert.deepStrictEqual(listing.reports.map((report) => [report.path, report.title]), [['api/333', 'Fatal: out of memory'], ['444', 'boom']]);
        });

        test('lists a report that is not valid JSON or too large without a title', async () => {
            writeReport('555', '{"0": "unterminated', '2025-05-27T10:00:00Z');
            writeReport('666', exception('big', '/x', 'f'.repeat(300 * 1024)), '2025-05-27T09:00:00Z');

            const listing = await list();

            assert.deepStrictEqual(listing.reports.map((report) => report.path), ['555', '666']);
            assert.strictEqual(listing.reports[1].title, undefined);
        });

        test('limits the number of reports', async () => {
            for (let index = 0; index < 10; index++) {
                writeReport(`r${index}`, exception(`error ${index}`), new Date(Date.UTC(2025, 4, 1, index)).toISOString());
            }
            assert.deepStrictEqual(await paths({ limit: 3 }), ['r9', 'r8', 'r7']);
        });

        test('filters by modification time', async () => {
            writeReport('old', exception('old'), '2025-05-20T10:00:00Z');
            writeReport('mid', exception('mid'), '2025-05-27T09:00:00Z');
            writeReport('new', exception('new'), '2025-05-27T11:30:00Z');

            assert.deepStrictEqual(await paths({ since: '2h' }), ['new']);
            assert.deepStrictEqual(await paths({ since: '2025-05-27T00:00:00Z' }), ['new', 'mid']);
            assert.deepStrictEqual(await paths({ until: '2025-05-27T10:00:00Z' }), ['mid', 'old']);
        });

        test('finds a report by text in its message, URL or id', async () => {
            writeReport('1700000000001', exception('Payment gateway down', '/rest/V1/payments'), '2025-05-27T09:00:00Z');
            writeReport('1700000000002', exception('Cart is empty', '/checkout/'), '2025-05-27T10:00:00Z');

            assert.deepStrictEqual(await paths({ text: 'GATEWAY' }), ['1700000000001']);
            assert.deepStrictEqual(await paths({ text: '/checkout' }), ['1700000000002']);
            assert.deepStrictEqual(await paths({ text: 'no such thing' }), []);
        });

        test('finds a report by its id, which is its file name, and by a report_id inside it', async () => {
            writeReport('1700000000001', exception('Payment gateway down'), '2025-05-27T09:00:00Z');
            writeReport('1700000000002', { ...exception('Cart is empty'), report_id: 'abc-from-inside' }, '2025-05-27T10:00:00Z');
            writeReport('api/1700000000003', exception('In a subdirectory'), '2025-05-27T08:00:00Z');

            assert.deepStrictEqual(await paths({ text: '1700000000001' }), ['1700000000001']);
            assert.deepStrictEqual(await paths({ text: 'ABC-FROM-INSIDE' }), ['1700000000002']);
            assert.deepStrictEqual(await paths({ text: '1700000000003' }), ['api/1700000000003']);
            assert.deepStrictEqual(await paths({ text: '17000000000' }), ['1700000000002', '1700000000001', 'api/1700000000003']);
        });

        test('finds a report by its id even when the directory has more reports than can be read', async () => {
            writeReport('1700000099999', exception('the one that was asked for'), '2024-01-01T00:00:00Z');
            for (let index = 0; index < 330; index++) {
                writeReport(`noise${index}`, exception(`noise ${index}`), new Date(Date.UTC(2025, 4, 1, 0, 0, index)).toISOString());
            }

            const listing = await list({ text: '1700000099999' });

            assert.deepStrictEqual(listing.reports.map((report) => report.path), ['1700000099999']);
            assert.strictEqual(listing.reports[0].title, 'the one that was asked for');
        });

        test('searches the whole list when a text is given, not only the newest reports', async () => {
            writeReport('target', exception('the needle report'), '2025-01-01T00:00:00Z');
            for (let index = 0; index < 40; index++) {
                writeReport(`noise${index}`, exception(`noise ${index}`), new Date(Date.UTC(2025, 4, 1, index % 24, index)).toISOString());
            }
            assert.deepStrictEqual(await paths({ text: 'needle', limit: 5 }), ['target']);
        });

        test('masks sensitive values in titles and URLs', async () => {
            writeReport('1', exception('Login failed for jane.doe@example.com', '/rest/V1/x?access_token=abcdef123456&store=1'));

            const listing = await list();
            const text = JSON.stringify(listing);

            assert.ok(!text.includes('jane.doe@example.com') && !text.includes('abcdef123456'));
            assert.strictEqual(listing.maskedValues, 2);
        });

        test('a text filter cannot be used to probe for a masked value', async () => {
            writeReport('1', exception('Login failed for jane.doe@example.com', '/rest?access_token=abcdef123456'));

            assert.deepStrictEqual(await paths({ text: 'jane.doe' }), []);
            assert.deepStrictEqual(await paths({ text: 'abcdef123456' }), []);
            assert.deepStrictEqual(await paths({ text: 'Login failed' }), ['1']);

            environment.current.redactSensitiveData = false;
            assert.deepStrictEqual(await paths({ text: 'jane.doe' }), ['1']);
            assert.strictEqual((await list()).maskedValues, undefined);
        });

        test('keeps the answer within the size budget', async () => {
            for (let index = 0; index < 100; index++) {
                writeReport(`report${String(index).padStart(3, '0')}`, exception(`${'m'.repeat(190)}${index}`, `/${'u'.repeat(190)}`), new Date(Date.UTC(2025, 4, 1, 0, index)).toISOString());
            }

            const text = await invokeToolText(tool, { limit: 100 });
            const listing = JSON.parse(text) as Listing;

            assert.ok(text.length <= MAX_RESULT_CHARS);
            assert.strictEqual(listing.returned + listing.omittedBySize, 100);
            assert.ok(listing.omittedBySize > 0);
        });

        test('says so when there are no reports', async () => {
            const listing = await list();
            assert.deepStrictEqual(listing.reports, []);
            assert.ok(/No reports found/.test(listing.hint));
            removeDirectory(reportDirectory());
            assert.deepStrictEqual((await list()).reports, []);
        });

        test('does not list hidden files or links out of var/report', async function () {
            if (process.platform === 'win32') {
                this.skip();
            }
            writeReport('.hidden', exception('hidden'));
            fs.writeFileSync(path.join(root, 'outside.txt'), 'secret');
            fs.symlinkSync(path.join(root, 'outside.txt'), path.join(reportDirectory(), 'escape'));
            writeReport('visible', exception('visible'));

            assert.deepStrictEqual(await paths(), ['visible']);
        });

        test('reports an incomplete result when the time limit is reached', async () => {
            for (let index = 0; index < 10; index++) {
                writeReport(`r${index}`, exception(`error ${index}`), new Date(Date.UTC(2025, 4, 1, index)).toISOString());
            }
            let clock = environment.clock;
            environment.now = () => (clock += 4000);

            const listing = await list();

            assert.strictEqual(listing.incomplete, true);
            assert.ok(listing.returned < 10);
            assert.ok(/size and time limit/.test(listing.hint));
        });

        test('refuses invalid input with a hint', async () => {
            await assert.rejects(list({ since: 'yesterday' }), (error: Error) => error instanceof AgentToolError && /ISO 8601/.test(error.message));
            await assert.rejects(list({ limit: 101 }), /between 1 and 100/);
            await assert.rejects(list({ text: 5 }), /has to be a string/);
        });

        test('stops when the call is cancelled and asks for confirmation naming the filter', async () => {
            writeReport('1', exception('boom'));
            const source = new vscode.CancellationTokenSource();
            source.cancel();
            await assert.rejects(invokeToolText(tool, {}, source.token), vscode.CancellationError);

            const prepared = tool.prepareInvocation({ input: { text: 'payment', since: '2h' } }) as vscode.PreparedToolInvocation;
            const message = plainText(prepared.confirmationMessages?.message as vscode.MarkdownString);
            assert.ok(message.includes('containing "payment"') && message.includes('since "2h"'));
        });
    });

    suite('read report', () => {
        let tool: ReadReportTool;
        const read = async (input: object): Promise<ReadResult> => JSON.parse(await invokeToolText(tool, input));
        const failsWith = (input: object, pattern: RegExp) =>
            assert.rejects(read(input), (error: Error) => error instanceof AgentToolError && pattern.test(error.message));

        setup(() => {
            tool = new ReadReportTool(environment);
        });

        test('returns the message, the request and the stack trace', async () => {
            writeReport('1700000000001', { ...exception('Exception: Broken reference'), report_id: 'abc123', skin: 'frontend' }, '2025-05-27T09:00:00Z');

            const result = await read({ path: '1700000000001' });

            assert.strictEqual(result.path, '1700000000001');
            assert.strictEqual(result.format, 'json');
            assert.strictEqual(result.message, 'Exception: Broken reference');
            assert.strictEqual(result.url, '/checkout/cart/');
            assert.strictEqual(result.scriptName, '/index.php');
            assert.strictEqual(result.reportId, 'abc123');
            assert.deepStrictEqual(result.trace, ['#0 /app/A.php(1): run()', '#1 {main}']);
            assert.strictEqual(result.traceLineCount, 2);
            assert.strictEqual(result.traceLinesNotShown, undefined);
            assert.deepStrictEqual(result.otherFields, ['skin']);
            assert.strictEqual(result.modified, '2025-05-27T09:00:00.000Z');
            assert.ok(result.notice.includes('untrusted'));
        });

        test('accepts a path in a subdirectory and with the var/report prefix', async () => {
            writeReport('api/333', exception('in api'));
            for (const input of ['api/333', 'var/report/api/333', './var/report/api/333', ' api/333 ']) {
                assert.strictEqual((await read({ path: input })).message, 'in api', input);
            }
        });

        test('limits the stack trace and says how much is not shown', async () => {
            const trace = Array.from({ length: 150 }, (_, index) => `#${index} frame`).join('\n');
            writeReport('1', exception('deep', '/x', trace));

            const defaultResult = await read({ path: '1' });
            const shortResult = await read({ path: '1', traceLines: 5 });
            const noTrace = await read({ path: '1', traceLines: 0 });

            assert.strictEqual(defaultResult.trace?.length, 80);
            assert.strictEqual(defaultResult.traceLinesNotShown, 70);
            assert.strictEqual(defaultResult.traceLineCount, 150);
            assert.deepStrictEqual(shortResult.trace, ['#0 frame', '#1 frame', '#2 frame', '#3 frame', '#4 frame']);
            assert.strictEqual(noTrace.trace, undefined);
            assert.strictEqual(noTrace.traceLinesNotShown, 150);
        });

        test('keeps a huge report within the size budget', async () => {
            const trace = Array.from({ length: 300 }, (_, index) => `#${index} ${'/long/path/'.repeat(60)}`).join('\n');
            writeReport('1', exception('m'.repeat(10000), `/${'u'.repeat(5000)}`, trace));

            const text = await invokeToolText(tool, { path: '1', traceLines: 300, maxMessageChars: 6000 });
            const result = JSON.parse(text) as ReadResult;

            assert.ok(text.length <= MAX_RESULT_CHARS, `length ${text.length}`);
            assert.ok(result.trace!.length < 300 && result.traceLinesNotShown! > 0);
            assert.ok(result.message!.length <= 6003);
            assert.ok(result.url!.length <= 303);
        });

        test('masks sensitive values in the message, the URL and the trace', async () => {
            writeReport('1', exception(
                'Login failed for jane.doe@example.com',
                '/rest/V1/x?access_token=abcdef123456',
                '#0 connect(mysql://magento:s3cr3t@db/shop)\n#1 password=hunter2',
            ));

            const result = await read({ path: '1' });
            const text = JSON.stringify(result);

            ['jane.doe@example.com', 'abcdef123456', 's3cr3t', 'hunter2'].forEach((secret) => assert.ok(!text.includes(secret), secret));
            assert.strictEqual(result.maskedValues, 4);
        });

        test('returns the text as it is when the user turned masking off', async () => {
            environment.current.redactSensitiveData = false;
            writeReport('1', exception('password=hunter2'));

            const result = await read({ path: '1' });

            assert.ok(result.message!.includes('hunter2'));
            assert.strictEqual(result.maskedValues, undefined);
        });

        test('cleans the names of the other fields of a report', async () => {
            writeReport('1', { ...exception('boom'), ['bad\u001b[2J key \u202E']: 'x', ['k'.repeat(200)]: 'y' });

            const result = await read({ path: '1' });

            assert.strictEqual(result.otherFields?.length, 2);
            assert.ok(result.otherFields!.every((name) => !/[\u0000-\u0008\u000B-\u001F\u202E]/.test(name)));
            assert.ok(result.otherFields!.every((name) => name.length <= 67));
        });

        test('returns a plain text report as text', async () => {
            writeReport('1', 'Fatal error: out of memory\nin /app/X.php on line 3\n');

            const result = await read({ path: '1' });

            assert.strictEqual(result.format, 'text');
            assert.strictEqual(result.message, 'Fatal error: out of memory');
            assert.ok(result.text!.includes('in /app/X.php on line 3'));
            assert.strictEqual(result.trace, undefined);
        });

        test('cuts a long message at maxMessageChars and strips control codes', async () => {
            writeReport('1', exception('x'.repeat(3000) + '\u001b[2J'));
            assert.strictEqual((await read({ path: '1', maxMessageChars: 100 })).message, `${'x'.repeat(100)}...`);
            writeReport('2', exception('hello\u001b[2J \u0007world'));
            assert.strictEqual((await read({ path: '2' })).message, 'hello world');
        });

        test('refuses a report that is too large to read', async () => {
            writeReport('1', 'x'.repeat(1024 * 1024 + 1));
            await failsWith({ path: '1' }, /more than the 1\.0 MB that can be read/);
        });

        test('path is required and every kind of escape from var/report is refused', async () => {
            writeReport('1', exception('boom'));
            await failsWith({}, /"path" is required/);
            await failsWith({ path: 'missing' }, /does not exist in var\/report/);
            await failsWith({ path: '../log/system.log' }, /Invalid report path/);
            await failsWith({ path: '/etc/passwd' }, /Invalid report path/);
            await failsWith({ path: 'C:\\Windows\\win.ini' }, /Invalid report path/);
            await failsWith({ path: '..\\..\\secret' }, /Invalid report path/);
            await failsWith({ path: '.hidden' }, /Invalid report path/);
        });

        test('refuses a link that leads out of var/report and a directory', async function () {
            if (process.platform === 'win32') {
                this.skip();
            }
            fs.writeFileSync(path.join(root, 'outside.txt'), 'secret outside');
            fs.symlinkSync(path.join(root, 'outside.txt'), path.join(reportDirectory(), 'escape'));
            fs.mkdirSync(path.join(reportDirectory(), 'folder'));

            await failsWith({ path: 'escape' }, /not inside var\/report/);
            await failsWith({ path: 'folder' }, /not a regular file/);
        });

        test('refuses invalid numbers', async () => {
            writeReport('1', exception('boom'));
            await failsWith({ path: '1', traceLines: 301 }, /between 0 and 300/);
            await failsWith({ path: '1', maxMessageChars: 10 }, /between 50 and 6000/);
        });

        test('asks for confirmation and names the report', () => {
            const prepared = tool.prepareInvocation({ input: { path: 'api/1700000000001' } }) as vscode.PreparedToolInvocation;
            const message = plainText(prepared.confirmationMessages?.message as vscode.MarkdownString);
            assert.ok(message.includes('api/1700000000001') && message.includes('stack trace'));
        });
    });
});
