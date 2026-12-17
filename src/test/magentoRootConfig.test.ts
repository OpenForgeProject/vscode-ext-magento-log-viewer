/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as assert from 'assert';
import * as vscode from 'vscode';
import * as path from "path";
import { getEffectiveMagentoRoot } from '../helpers';
suite('Magento Root Configuration Test Suite', function () {
    this.timeout(10000);

    setup(async () => {
        const config = vscode.workspace.getConfiguration('magentoLogViewer');
        await config.update('magentoRoot', undefined, vscode.ConfigurationTarget.Global);
    });

    teardown(async () => {
        const config = vscode.workspace.getConfiguration('magentoLogViewer');
        await config.update('magentoRoot', undefined, vscode.ConfigurationTarget.Global);
    });

    test('getEffectiveMagentoRoot should return configured path when set', async () => {
        const config = vscode.workspace.getConfiguration('magentoLogViewer');
        const testPath = '/custom/magento/path';

        await config.update('magentoRoot', testPath, vscode.ConfigurationTarget.Global);

        const effectivePath = getEffectiveMagentoRoot();
        assert.strictEqual(effectivePath, testPath, 'Should return the configured Magento root path');
    });

    test('getEffectiveMagentoRoot should return workspace root when configuration is empty', async () => {
        // Explicitly set configuration to empty string
        const config = vscode.workspace.getConfiguration('magentoLogViewer');
        await config.update('magentoRoot', '', vscode.ConfigurationTarget.Global);

        const workspaceFolders = vscode.workspace.workspaceFolders;

        if (workspaceFolders && workspaceFolders.length > 0) {
            const effectivePath = getEffectiveMagentoRoot();
            const expectedPath = workspaceFolders[0].uri.fsPath;
            assert.strictEqual(effectivePath, expectedPath, 'Should return workspace root when magentoRoot is empty');
        } else {
            // If no workspace is open, should return empty string
            const effectivePath = getEffectiveMagentoRoot();
            assert.strictEqual(effectivePath, '', 'Should return empty string when no workspace is open');
        }
    });

    test('getEffectiveMagentoRoot should return workspace root when configuration is whitespace only', async () => {
        const config = vscode.workspace.getConfiguration('magentoLogViewer');

        await config.update('magentoRoot', '   ', vscode.ConfigurationTarget.Global);

        const workspaceFolders = vscode.workspace.workspaceFolders;

        if (workspaceFolders && workspaceFolders.length > 0) {
            const effectivePath = getEffectiveMagentoRoot();
            const expectedPath = workspaceFolders[0].uri.fsPath;
            assert.strictEqual(effectivePath, expectedPath, 'Should return workspace root when magentoRoot is only whitespace');
        } else {
            // If no workspace is open, should return empty string
            const effectivePath = getEffectiveMagentoRoot();
            assert.strictEqual(effectivePath, '', 'Should return empty string when no workspace is open');
        }
    });

    test('getEffectiveMagentoRoot should handle workspaceUri parameter', async () => {
        const workspaceFolders = vscode.workspace.workspaceFolders;

        if (workspaceFolders && workspaceFolders.length > 0) {
            const workspaceUri = workspaceFolders[0].uri;

            const config = vscode.workspace.getConfiguration('magentoLogViewer', workspaceUri);
            const testPath = '/workspace/specific/path';

            await config.update('magentoRoot', testPath, vscode.ConfigurationTarget.Workspace);

            const effectivePath = getEffectiveMagentoRoot(workspaceUri);
            assert.strictEqual(effectivePath, testPath, 'Should return workspace-specific configured path');
        }
    });

    test('getEffectiveMagentoRoot should treat Windows absolute paths as absolute', async () => {
        const workspaceFolders = vscode.workspace.workspaceFolders;

        if (workspaceFolders && workspaceFolders.length > 0) {
            const workspaceUri = workspaceFolders[0].uri;
            const config = vscode.workspace.getConfiguration('magentoLogViewer', workspaceUri);
            const windowsPath = 'C:\\magento\\app';

            await config.update('magentoRoot', windowsPath, vscode.ConfigurationTarget.Workspace);

            const effectivePath = getEffectiveMagentoRoot(workspaceUri);
            assert.strictEqual(effectivePath, windowsPath, 'Should preserve Windows absolute paths without resolving against the workspace');
        }
    });

    test('getEffectiveMagentoRoot should treat UNC paths as absolute', async () => {
        const workspaceFolders = vscode.workspace.workspaceFolders;

        if (workspaceFolders && workspaceFolders.length > 0) {
            const workspaceUri = workspaceFolders[0].uri;
            const config = vscode.workspace.getConfiguration('magentoLogViewer', workspaceUri);
            const uncPath = '\\\\\server\\share\\magento';

            await config.update('magentoRoot', uncPath, vscode.ConfigurationTarget.Workspace);

            const effectivePath = getEffectiveMagentoRoot(workspaceUri);
            assert.strictEqual(effectivePath, uncPath, 'Should preserve UNC paths without resolving against the workspace');
        }
    });

    test('getEffectiveMagentoRoot should resolve relative paths against the provided workspaceUri', async () => {
        const workspaceFolders = vscode.workspace.workspaceFolders;

        if (workspaceFolders && workspaceFolders.length > 0) {
            const workspaceUri = workspaceFolders[0].uri;
            const config = vscode.workspace.getConfiguration('magentoLogViewer', workspaceUri);
            const relativePath = 'subdir/magento';

            await config.update('magentoRoot', relativePath, vscode.ConfigurationTarget.Workspace);

            const effectivePath = getEffectiveMagentoRoot(workspaceUri);
            assert.strictEqual(
                effectivePath,
                path.resolve(workspaceUri.fsPath, relativePath),
                'Should resolve relative paths against the specific workspace root',
            );
        }
    });

});
