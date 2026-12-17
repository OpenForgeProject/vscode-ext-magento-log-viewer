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
import { countLogEntriesAsync } from '../helpers/caching';
import { ReportViewerProvider } from '../logViewer';
import { InMemoryMemento } from './support/inMemoryMemento';
import { spyOnReadStreams } from './support/readStreamSpy';
import { waitFor } from './support/waitFor';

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

    test('refreshes the report view when a report is created in a subfolder', async function () {
        this.timeout(20000);
        const reportFolder = path.join(magentoRoot, 'var', 'report', 'api');
        fs.mkdirSync(reportFolder);
        const reportViewerProvider = new ReportViewerProvider(magentoRoot);
        activateExtension(context, magentoRoot, reportViewerProvider);
        const initialCleanupDelayMs = 2500;
        await new Promise(resolve => setTimeout(resolve, initialCleanupDelayMs));

        let refreshCount = 0;
        context.subscriptions.push(reportViewerProvider.onDidChangeTreeData(() => refreshCount++));
        let createdReports = 0;
        const deadline = Date.now() + 10000;
        while (refreshCount === 0 && Date.now() < deadline) {
            fs.writeFileSync(path.join(reportFolder, `report-${createdReports++}`), '"Error report"');
            await new Promise(resolve => setTimeout(resolve, 250));
        }

        assert.ok(refreshCount > 0, 'Creating a report in var/report/api should refresh the report view');
    });

    test('keeps counting incrementally when the log watcher reports an appended file', async function () {
        this.timeout(30000);
        const entry = (index: number) => `[2025-05-27T19:42:17.646000+00:00] main.INFO: entry ${index}\n`;
        const logFile = path.join(magentoRoot, 'var', 'log', 'system.log');
        fs.writeFileSync(logFile, entry(1) + entry(2));
        const logProvider = activateExtension(context, magentoRoot, new ReportViewerProvider(magentoRoot));
        assert.ok(logProvider, 'activateExtension should return the log provider');
        const initialCountingDelayMs = 2500;
        await new Promise(resolve => setTimeout(resolve, initialCountingDelayMs));
        await countLogEntriesAsync(logFile);

        let treeChanges = 0;
        context.subscriptions.push(logProvider.onDidChangeTreeData(() => treeChanges++));
        const reads = spyOnReadStreams();
        try {
            fs.appendFileSync(logFile, entry(3));
            await waitFor(() => treeChanges > 0, 15000);
            const badgeUpdateDelayMs = 900;
            await new Promise(resolve => setTimeout(resolve, badgeUpdateDelayMs));

            assert.ok(reads.starts.length > 0, 'The appended entry should have been counted');
            assert.deepStrictEqual(
                reads.starts.filter(start => !start),
                [],
                `The count restarted at byte 0 after the file watcher event: ${JSON.stringify(reads.starts)}`,
            );
        } finally {
            reads.restore();
        }
    });
});
