/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as vscode from 'vscode';

export class InMemoryMemento implements vscode.Memento {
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

export function createExtensionContextStub(workspaceState: vscode.Memento): vscode.ExtensionContext {
    return { workspaceState } as unknown as vscode.ExtensionContext;
}
