/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as assert from 'assert';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import * as vscode from 'vscode';
import { TailingManager } from '../helpers';

class InMemoryMemento implements vscode.Memento {
    private readonly values = new Map<string, unknown>();

    keys(): readonly string[] {
        return Array.from(this.values.keys());
    }

    get<T>(key: string, defaultValue?: T): T | undefined {
        return this.values.has(key) ? (this.values.get(key) as T) : defaultValue;
    }

    update(key: string, value: unknown): Thenable<void> {
        this.values.set(key, value);
        return Promise.resolve();
    }
}

suite('Tailing Persistence Test Suite', () => {
    let tempDir: string;
    let logFilePath: string;
    let workspaceState: InMemoryMemento;
    let manager: TailingManager;

    const persistedFilePaths = (): string[] =>
        (workspaceState.get<{ filePath: string }[]>('tailedFiles', []) ?? []).map(item => item.filePath);

    setup(() => {
        tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'magento-tailing-persistence-'));
        logFilePath = path.join(tempDir, 'system.log');
        fs.writeFileSync(logFilePath, '');
        workspaceState = new InMemoryMemento();
        manager = new TailingManager(
            { workspaceState } as unknown as vscode.ExtensionContext,
            async () => undefined,
        );
    });

    teardown(() => {
        manager.dispose();
        fs.rmSync(tempDir, { recursive: true, force: true });
    });

    test('persists the tailed file as soon as tailing starts', async () => {
        await manager.startTailing(logFilePath);

        assert.deepStrictEqual(persistedFilePaths(), [logFilePath]);
    });

    test('keeps the persisted state when the manager is disposed repeatedly', async () => {
        await manager.startTailing(logFilePath);

        manager.dispose();
        manager.dispose();

        assert.deepStrictEqual(persistedFilePaths(), [logFilePath]);
    });

    test('removes the file from the persisted state when tailing is stopped', async () => {
        await manager.startTailing(logFilePath);

        manager.stopTailing(logFilePath);

        assert.deepStrictEqual(persistedFilePaths(), []);
    });
});
