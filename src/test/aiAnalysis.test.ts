/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as assert from 'assert';
import * as vscode from 'vscode';
import { explainError } from '../aiAnalysis';
import { CommandStub, stubCommand } from './support/commandStub';

suite('AI Analysis Test Suite', () => {
    const logLine = '[2025-05-27T19:42:17.646000+00:00] main.ERROR: Payment failed for customer jane.doe@example.com';
    let chat: CommandStub;

    setup(() => {
        chat = stubCommand('workbench.action.chat.open');
    });

    teardown(async () => {
        chat.restore();
        await vscode.commands.executeCommand('workbench.action.closeAllEditors');
    });

    async function selectLogLineInEditor(): Promise<void> {
        const document = await vscode.workspace.openTextDocument({ content: logLine, language: 'log' });
        const editor = await vscode.window.showTextDocument(document);
        editor.selection = new vscode.Selection(0, 0, 0, logLine.length);
    }

    test('opens the chat with the log entry as a draft that is not sent automatically', async () => {
        await selectLogLineInEditor();

        await explainError();

        assert.strictEqual(chat.calls.length, 1);
        const [options] = chat.calls[0] as [{ query: string; isPartialQuery?: boolean }];
        assert.strictEqual(options.isPartialQuery, true);
        assert.ok(options.query.includes(logLine), 'The draft should contain the selected log entry');
    });
});
