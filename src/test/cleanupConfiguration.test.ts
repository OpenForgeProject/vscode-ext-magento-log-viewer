/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as assert from 'assert';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import * as vscode from 'vscode';
import { autoCleanupOldLogFiles, startPeriodicCleanup, stopPeriodicCleanup } from '../helpers';
import { LogViewerProvider, ReportViewerProvider } from '../logViewer';

suite('Cleanup Configuration Test Suite', function () {
    this.timeout(10000);

    const settings = ['enableAutoCleanup', 'autoCleanupMaxAge', 'enablePeriodicCleanup', 'periodicCleanupInterval'];
    let magentoRoot: string;

    const updateSetting = (name: string, value: unknown) =>
        vscode.workspace
            .getConfiguration('magentoLogViewer')
            .update(name, value, vscode.ConfigurationTarget.Global);

    setup(() => {
        magentoRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'magento-cleanup-config-'));
        fs.mkdirSync(path.join(magentoRoot, 'var', 'log'), { recursive: true });
    });

    teardown(async () => {
        stopPeriodicCleanup();
        for (const name of settings) {
            await updateSetting(name, undefined);
        }
        fs.rmSync(magentoRoot, { recursive: true, force: true });
    });

    test('names the valid duration formats when the maximum age is invalid', async () => {
        await updateSetting('enableAutoCleanup', true);
        await updateSetting('autoCleanupMaxAge', 'soon');

        const result = await autoCleanupOldLogFiles(magentoRoot, false);

        assert.strictEqual(result.deletedCount, 0);
        assert.ok(
            result.errors[0].endsWith('Use format like 30min, 2h, 7d, 2w, 3M'),
            `Unexpected message: ${result.errors[0]}`,
        );
    });

    test('registers the disposal of the periodic cleanup once per extension context', async () => {
        await updateSetting('enablePeriodicCleanup', true);
        await updateSetting('periodicCleanupInterval', '5min');
        const context = { subscriptions: [] as vscode.Disposable[] } as unknown as vscode.ExtensionContext;
        const provider = { refresh: () => undefined };

        for (let restart = 0; restart < 3; restart++) {
            startPeriodicCleanup(
                context,
                magentoRoot,
                provider as unknown as LogViewerProvider,
                provider as unknown as ReportViewerProvider,
            );
        }

        assert.strictEqual(context.subscriptions.length, 1);
    });
});
