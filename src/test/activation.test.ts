/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as assert from 'assert';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import * as vscode from 'vscode';
import { activateExtension } from '../helpers';
import { ReportViewerProvider } from '../logViewer';
import { InMemoryMemento } from './support/inMemoryMemento';

suite('Extension Activation Test Suite', () => {
    let magentoRoot: string;
    let context: vscode.ExtensionContext;

    setup(() => {
        magentoRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'magento-activation-'));
        fs.mkdirSync(path.join(magentoRoot, 'var', 'log'), { recursive: true });
        fs.mkdirSync(path.join(magentoRoot, 'var', 'report'), { recursive: true });
        context = { subscriptions: [], workspaceState: new InMemoryMemento() } as unknown as vscode.ExtensionContext;
    });

    teardown(() => {
        context.subscriptions.forEach(disposable => disposable.dispose());
        fs.rmSync(magentoRoot, { recursive: true, force: true });
    });

    test('activateExtension registers every command a configured Magento project needs', async () => {
        activateExtension(context, magentoRoot, new ReportViewerProvider(magentoRoot));

        const registeredCommands = await vscode.commands.getCommands(true);
        const expectedCommands = [
            'magento-log-viewer.refreshLogFiles',
            'magento-log-viewer.deleteReportFile',
            'magento-log-viewer.startTailing',
            'magento-log-viewer.stopTailing',
            'magento-log-viewer.stopAllTailing',
            'magento-log-viewer.toggleTailing',
        ];

        for (const command of expectedCommands) {
            assert.ok(registeredCommands.includes(command), `Command ${command} should be registered`);
        }
    });

    test('deleteReportFile command removes the report of the given tree item', async () => {
        const reportPath = path.join(magentoRoot, 'var', 'report', '123456');
        fs.writeFileSync(reportPath, '["Error report"]');
        activateExtension(context, magentoRoot, new ReportViewerProvider(magentoRoot));

        await vscode.commands.executeCommand('magento-log-viewer.deleteReportFile', {
            command: { command: 'magento-log-viewer.openFile', title: 'Open', arguments: [reportPath] },
        });

        assert.strictEqual(fs.existsSync(reportPath), false);
    });
});
