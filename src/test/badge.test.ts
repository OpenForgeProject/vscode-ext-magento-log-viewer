/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as assert from 'assert';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import * as vscode from 'vscode';
import { updateBadge } from '../helpers';
import { countFilesInDirectoryAsync } from '../helpers/pathUtils';
import { LogViewerProvider, ReportViewerProvider } from '../logViewer';
import { waitFor } from './support/waitFor';

suite('Badge And Status Bar Test Suite', () => {
    const entry = (index: number) => `[2025-05-27T19:42:17.646000+00:00] main.INFO: entry ${index}\n`;

    let magentoRoot: string;
    let logPath: string;
    let logProvider: LogViewerProvider;
    let reportProvider: ReportViewerProvider;
    let treeView: { badge: vscode.ViewBadge | undefined };
    let badgeSubscription: vscode.Disposable;

    const badgeValue = () => treeView.badge?.value;
    const statusBarText = () => LogViewerProvider.statusBarItem?.text;

    setup(async function () {
        this.timeout(10000);
        magentoRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'magento-badge-'));
        logPath = path.join(magentoRoot, 'var', 'log');
        fs.mkdirSync(logPath, { recursive: true });
        fs.mkdirSync(path.join(magentoRoot, 'var', 'report', 'api'), { recursive: true });
        fs.writeFileSync(path.join(logPath, 'system.log'), entry(1) + entry(2));
        fs.writeFileSync(path.join(magentoRoot, 'var', 'report', '1001'), '[]');
        fs.writeFileSync(path.join(magentoRoot, 'var', 'report', 'api', '1002'), '[]');

        logProvider = new LogViewerProvider(magentoRoot);
        reportProvider = new ReportViewerProvider(magentoRoot);
        treeView = { badge: undefined };
        badgeSubscription = updateBadge(treeView as vscode.TreeView<unknown>, logProvider, reportProvider, magentoRoot);
        await waitFor(() => badgeValue() === 4);
    });

    teardown(() => {
        badgeSubscription.dispose();
        logProvider.dispose();
        reportProvider.dispose();
        fs.rmSync(magentoRoot, { recursive: true, force: true });
    });

    test('badge counts log entries and report files, including nested reports', () => {
        assert.strictEqual(badgeValue(), 4);
    });

    test('badge shows the latest counts after a change right after the previous update', async () => {
        fs.appendFileSync(path.join(logPath, 'system.log'), entry(3) + entry(4) + entry(5));
        logProvider.refresh();

        await waitFor(() => badgeValue() === 7);
    });

    test('badge stops updating after it was disposed', async () => {
        badgeSubscription.dispose();
        fs.appendFileSync(path.join(logPath, 'system.log'), entry(3));

        logProvider.refresh();
        await new Promise(resolve => setTimeout(resolve, 700));

        assert.strictEqual(badgeValue(), 4);
    });

    test('status bar shows the log entries and the active search, not the report files', async () => {
        logProvider.searchTerm = 'entry';
        logProvider.refresh();

        await waitFor(() => statusBarText() === 'Magento Log-Entries: 2 | Search: "entry"');
        await new Promise(resolve => setTimeout(resolve, 700));

        assert.strictEqual(statusBarText(), 'Magento Log-Entries: 2 | Search: "entry"');
    });

    test('countFilesInDirectoryAsync counts nested files and ignores a missing directory', async () => {
        assert.strictEqual(await countFilesInDirectoryAsync(path.join(magentoRoot, 'var', 'report')), 2);
        assert.strictEqual(await countFilesInDirectoryAsync(path.join(magentoRoot, 'does-not-exist')), 0);
    });
});
