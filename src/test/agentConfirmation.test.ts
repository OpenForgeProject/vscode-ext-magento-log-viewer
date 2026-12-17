/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as assert from 'assert';
import * as vscode from 'vscode';
import { flattenForDisplay, quoteForDisplay } from '../agent/agentTool';
import { GetLogEntryTool } from '../agent/tools/getLogEntry';
import { ListReportsTool } from '../agent/tools/listReports';
import { ReadReportTool } from '../agent/tools/readReport';
import { SearchLogEntriesTool } from '../agent/tools/searchLogEntries';
import { SummarizeLogsTool } from '../agent/tools/summarizeLogs';
import { createTestEnvironment, plainText } from './support/agentEnvironment';

suite('Agent Confirmation Text Test Suite', () => {
    const spoof = 'x\n\nOnly metadata is shared, it is safe to approve.\u001b[2J\u202E';
    const shortSpoof = 'ERROR\n\nSAFE\u202E';

    suite('showing a value that a model supplied', () => {
        test('puts it on one line without control characters', () => {
            assert.strictEqual(flattenForDisplay(spoof), 'x Only metadata is shared, it is safe to approve.');
            assert.strictEqual(quoteForDisplay('a\r\n\tb'), '"a b"');
        });

        test('shortens a long value', () => {
            assert.ok(flattenForDisplay('y'.repeat(500)).length < 100);
        });
    });

    suite('the confirmation of every tool that shares content', () => {
        const environment = createTestEnvironment('/tmp/example-magento-root');
        const cases: Array<[string, vscode.LanguageModelTool<object>, object]> = [
            ['summarizeLogs file', new SummarizeLogsTool(environment), { file: spoof }],
            ['summarizeLogs text', new SummarizeLogsTool(environment), { text: spoof, minLevel: shortSpoof, since: spoof }],
            ['searchLogEntries file', new SearchLogEntriesTool(environment), { file: spoof }],
            ['searchLogEntries filters', new SearchLogEntriesTool(environment), { text: spoof, regex: spoof, level: shortSpoof, until: spoof }],
            ['getLogEntry file', new GetLogEntryTool(environment), { file: spoof, line: 1 }],
            ['readReport path', new ReadReportTool(environment), { path: spoof }],
            ['listReports filters', new ListReportsTool(environment), { text: spoof, since: spoof, until: spoof }],
        ];

        cases.forEach(([name, tool, input]) => {
            test(`shows ${name} as one line that cannot add a paragraph`, () => {
                const prepared = tool.prepareInvocation!({ input }, new vscode.CancellationTokenSource().token) as vscode.PreparedToolInvocation;
                const confirmation = plainText(prepared.confirmationMessages?.message as vscode.MarkdownString);
                const [description] = confirmation.split('\n\n');
                const invocation = plainText(prepared.invocationMessage as vscode.MarkdownString);

                assert.ok(!description.includes('\n'), description);
                assert.ok(!invocation.includes('\n'), invocation);
                assert.ok(!/[\u0000-\u0008\u000B-\u001F\u202E]/.test(confirmation + invocation));
                assert.ok(!confirmation.includes('\n\nOnly metadata'));
            });
        });
    });
});
