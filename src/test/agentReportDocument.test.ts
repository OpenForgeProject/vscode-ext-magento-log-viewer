/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as assert from 'assert';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { parseReportDocument, readReportFile } from '../agent/reportDocument';

suite('Agent Report Document Test Suite', () => {
    suite('parsing Magento JSON reports', () => {
        test('reads the message, the stack trace and the request', () => {
            const document = parseReportDocument(JSON.stringify({
                '0': 'Exception: Broken reference',
                '1': '#0 /app/A.php(1): a()\n#1 /app/B.php(2): b()',
                '2': '#2 {main}',
                url: '/customer/account/login/',
                script_name: '/index.php',
                report_id: '12345abcde',
                skin: 'frontend',
            }));

            assert.strictEqual(document.format, 'json');
            assert.strictEqual(document.message, 'Exception: Broken reference');
            assert.deepStrictEqual(document.trace, ['#0 /app/A.php(1): a()', '#1 /app/B.php(2): b()', '#2 {main}']);
            assert.strictEqual(document.url, '/customer/account/login/');
            assert.strictEqual(document.scriptName, '/index.php');
            assert.strictEqual(document.reportId, '12345abcde');
            assert.deepStrictEqual(document.otherKeys, ['skin']);
            assert.strictEqual(document.text, undefined);
        });

        test('orders the numeric keys by number, not as text', () => {
            const document = parseReportDocument(JSON.stringify({ '10': 'ten', '2': 'two', '0': 'message', '1': 'one' }));
            assert.deepStrictEqual(document.trace, ['one', 'two', 'ten']);
        });

        test('splits trace parts with CRLF and keeps empty lines', () => {
            assert.deepStrictEqual(parseReportDocument(JSON.stringify({ '0': 'm', '1': 'a\r\n\r\nb' })).trace, ['a', '', 'b']);
        });

        test('accepts numbers as text and ignores values that are objects', () => {
            const document = parseReportDocument(JSON.stringify({ '0': 42, '1': { nested: true }, url: 7, report_id: null }));
            assert.strictEqual(document.message, '42');
            assert.deepStrictEqual(document.trace, []);
            assert.strictEqual(document.url, '7');
            assert.strictEqual(document.reportId, undefined);
        });

        test('treats a JSON string as the message and a JSON array like numeric keys', () => {
            assert.strictEqual(parseReportDocument('"Just a message"').message, 'Just a message');
            const fromArray = parseReportDocument(JSON.stringify(['message', 'line 1\nline 2']));
            assert.strictEqual(fromArray.message, 'message');
            assert.deepStrictEqual(fromArray.trace, ['line 1', 'line 2']);
        });

        test('has no message when key 0 is missing', () => {
            const document = parseReportDocument(JSON.stringify({ url: '/x' }));
            assert.strictEqual(document.message, undefined);
            assert.deepStrictEqual(document.trace, []);
        });

        test('does not look at prototype properties of the JSON', () => {
            const document = parseReportDocument('{"__proto__": {"url": "/evil"}, "0": "m"}');
            assert.strictEqual(document.url, undefined);
            assert.strictEqual(document.message, 'm');
        });
    });

    suite('parsing other content', () => {
        test('treats text that is not JSON as plain text and uses its first line as the message', () => {
            const document = parseReportDocument('\nFatal: out of memory\nmore details\n');
            assert.strictEqual(document.format, 'text');
            assert.strictEqual(document.message, 'Fatal: out of memory');
            assert.strictEqual(document.text, '\nFatal: out of memory\nmore details\n');
            assert.deepStrictEqual(document.trace, []);
        });

        test('treats JSON that is no object or string as text', () => {
            ['null', '5', 'true'].forEach((content) => assert.strictEqual(parseReportDocument(content).format, 'text', content));
        });

        test('handles empty and broken content', () => {
            assert.strictEqual(parseReportDocument('').message, undefined);
            assert.strictEqual(parseReportDocument('{"0": "unterminated').format, 'text');
            assert.strictEqual(parseReportDocument('   \n  ').message, undefined);
        });

        test('parses a large report quickly', () => {
            const content = JSON.stringify({ '0': 'm', '1': Array.from({ length: 50000 }, (_, index) => `#${index} frame`).join('\n') });
            const started = Date.now();
            assert.strictEqual(parseReportDocument(content).trace.length, 50000);
            assert.ok(Date.now() - started < 1000);
        });
    });

    suite('reading a file', () => {
        let directory: string;
        const reportPath = () => path.join(directory, 'report');

        setup(() => {
            directory = fs.mkdtempSync(path.join(os.tmpdir(), 'magento-report-document-'));
        });

        teardown(() => {
            fs.rmSync(directory, { recursive: true, force: true });
        });

        test('reads and parses a report', async () => {
            fs.writeFileSync(reportPath(), JSON.stringify({ '0': 'boom' }));
            const read = await readReportFile(reportPath());
            assert.ok(!read.tooLarge && read.document.message === 'boom');
        });

        test('refuses a file above the size limit without reading it, and accepts one exactly at the limit', async () => {
            fs.writeFileSync(reportPath(), 'x'.repeat(1000));
            assert.deepStrictEqual(await readReportFile(reportPath(), 999), { tooLarge: true, sizeBytes: 1000 });
            const atLimit = await readReportFile(reportPath(), 1000);
            assert.strictEqual(atLimit.tooLarge, false);
        });

        test('reads multi-byte text', async () => {
            fs.writeFileSync(reportPath(), JSON.stringify({ '0': 'Datenbank ü€😀' }));
            const read = await readReportFile(reportPath());
            assert.ok(!read.tooLarge && read.document.message === 'Datenbank ü€😀');
        });
    });
});
