/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as assert from 'assert';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import * as vscode from 'vscode';
import { ReportViewerProvider } from '../logViewer';
import { BaseLogProvider } from '../providers/baseLogProvider';
import { waitFor } from './support/waitFor';

suite('View Settings Reload Test Suite', function () {
    this.timeout(15000);

    const viewSettings = ['groupByMessage', 'searchCaseSensitive', 'searchUseRegex'];

    interface ViewSettingsInternals {
        groupByMessage: boolean;
        searchCaseSensitive: boolean;
        searchUseRegex: boolean;
    }

    let tempDir: string;
    let provider: ReportViewerProvider;
    let settings: ViewSettingsInternals;
    let treeChanges: number;

    const updateSetting = (name: string, value: unknown) =>
        vscode.workspace
            .getConfiguration('magentoLogViewer')
            .update(name, value, vscode.ConfigurationTarget.Global);

    setup(async () => {
        tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'magento-settings-'));
        fs.mkdirSync(path.join(tempDir, 'var', 'report'), { recursive: true });
        provider = new ReportViewerProvider(tempDir);
        settings = provider as unknown as ViewSettingsInternals;

        await new Promise<void>(resolve => {
            const subscription = provider.onDidChangeTreeData(() => {
                subscription.dispose();
                resolve();
            });
        });
        await new Promise(resolve => setTimeout(resolve, BaseLogProvider.TREE_REFRESH_INTERVAL_MS + 50));
        treeChanges = 0;
        provider.onDidChangeTreeData(() => treeChanges++);
    });

    teardown(async () => {
        provider.dispose();
        for (const name of [...viewSettings, 'cacheMaxFiles']) {
            await updateSetting(name, undefined);
        }
        fs.rmSync(tempDir, { recursive: true, force: true });
    });

    test('applies a changed regex search setting without a reload', async () => {
        await updateSetting('searchUseRegex', true);

        await waitFor(() => settings.searchUseRegex === true);
    });

    test('applies a changed case sensitivity setting without a reload', async () => {
        await updateSetting('searchCaseSensitive', true);

        await waitFor(() => settings.searchCaseSensitive === true);
    });

    test('applies a changed grouping setting and refreshes the tree', async () => {
        await updateSetting('groupByMessage', false);

        await waitFor(() => settings.groupByMessage === false);
        await waitFor(() => treeChanges > 0);
    });

    test('ignores changes of unrelated settings', async () => {
        await updateSetting('cacheMaxFiles', 77);
        await new Promise(resolve => setTimeout(resolve, 500));

        assert.strictEqual(treeChanges, 0);
    });

    test('stops listening to setting changes after it was disposed', async () => {
        provider.dispose();

        await updateSetting('searchUseRegex', true);
        await new Promise(resolve => setTimeout(resolve, 500));

        assert.strictEqual(settings.searchUseRegex, false);
    });
});
