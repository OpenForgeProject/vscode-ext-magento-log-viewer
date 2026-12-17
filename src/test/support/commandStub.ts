/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as vscode from 'vscode';

type ExecuteCommandFunction = (command: string, ...args: unknown[]) => Thenable<unknown>;

export interface CommandStub {
    calls: unknown[][];
    restore(): void;
}

/**
 * Intercepts vscode.commands.executeCommand for one command id and records its arguments,
 * all other commands run unchanged. Call restore() in the teardown.
 */
export function stubCommand(commandId: string): CommandStub {
    const commandsApi = vscode.commands as unknown as { executeCommand: ExecuteCommandFunction };
    const original = commandsApi.executeCommand;
    const calls: unknown[][] = [];

    commandsApi.executeCommand = (command: string, ...args: unknown[]) => {
        if (command === commandId) {
            calls.push(args);
            return Promise.resolve(undefined);
        }
        return original.call(vscode.commands, command, ...args);
    };

    return {
        calls,
        restore: () => {
            commandsApi.executeCommand = original;
        },
    };
}
