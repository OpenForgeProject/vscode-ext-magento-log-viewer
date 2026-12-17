/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as assert from 'assert';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import * as vscode from 'vscode';
import { LogItem, LogViewerProvider } from '../logViewer';

suite('Lazy Log File Children Test Suite', () => {
    const fsModule: typeof fs = require('fs');
    const sampleLogContent = [
        '[2025-05-28T21:13:28.751586+00:00] .Info: Broken reference: the element is missing',
        '[2025-05-28T21:13:30.234567+00:00] .Error: Failed to load resource: status 404',
    ].join('\n');

    let magentoRoot: string;
    let systemLogPath: string;
    let provider: LogViewerProvider;
    let originalReadFileSync: typeof fs.readFileSync;
    let systemLogReads: number;

    setup(async function () {
        this.timeout(10000);
        magentoRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'magento-lazy-children-'));
        const logDir = path.join(magentoRoot, 'var', 'log');
        fs.mkdirSync(logDir, { recursive: true });
        systemLogPath = path.join(logDir, 'system.log');
        fs.writeFileSync(systemLogPath, sampleLogContent);
        fs.writeFileSync(path.join(logDir, 'empty.log'), '');

        systemLogReads = 0;
        originalReadFileSync = fsModule.readFileSync;
        fsModule.readFileSync = ((file: fs.PathOrFileDescriptor, ...rest: unknown[]) => {
            if (file === systemLogPath) {
                systemLogReads++;
            }
            return (originalReadFileSync as (...args: unknown[]) => unknown)(file, ...rest);
        }) as typeof fs.readFileSync;

        provider = new LogViewerProvider(magentoRoot);
        await new Promise<void>(resolve => {
            const subscription = provider.onDidChangeTreeData(() => {
                subscription.dispose();
                resolve();
            });
        });
    });

    teardown(() => {
        fsModule.readFileSync = originalReadFileSync;
        provider.dispose();
        fs.rmSync(magentoRoot, { recursive: true, force: true });
    });

    const findFileItem = async (fileName: string): Promise<LogItem> => {
        const items = await provider.getChildren();
        const item = items.find(candidate => candidate.label === fileName);
        assert.ok(item, `Expected a tree item for ${fileName}`);
        return item;
    };

    test('listing the log files does not read their content', async () => {
        const systemLog = await findFileItem('system.log');

        assert.strictEqual(systemLog.entryCount, 2);
        assert.strictEqual(systemLog.collapsibleState, vscode.TreeItemCollapsibleState.Collapsed);
        assert.strictEqual(systemLogReads, 0);
    });

    test('expanding a log file groups its entries by level', async () => {
        const systemLog = await findFileItem('system.log');

        const levelGroups = await provider.getChildren(systemLog);

        assert.deepStrictEqual(levelGroups.map(group => group.label).sort(), ['ERROR', 'INFO']);
        assert.strictEqual(systemLogReads, 1);
    });

    test('expanding a log file again reuses the loaded children', async () => {
        const systemLog = await findFileItem('system.log');

        const first = await provider.getChildren(systemLog);
        const second = await provider.getChildren(systemLog);

        assert.strictEqual(second, first);
        assert.strictEqual(systemLogReads, 1);
    });

    test('a log file without entries cannot be expanded', async () => {
        const emptyLog = await findFileItem('empty.log');

        assert.strictEqual(emptyLog.collapsibleState, vscode.TreeItemCollapsibleState.None);
        assert.deepStrictEqual(await provider.getChildren(emptyLog), []);
    });
});
