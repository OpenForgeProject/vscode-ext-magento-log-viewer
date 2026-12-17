/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as vscode from 'vscode';

type WarningMessageFunction = (message: string, ...items: string[]) => Thenable<string | undefined>;

export interface WarningMessageStub {
    messages: string[];
    restore(): void;
}

/**
 * Replaces vscode.window.showWarningMessage so tests can observe notifications
 * without showing UI. The optional answer is what the user "clicks".
 * Call restore() in the teardown.
 */
export function stubWarningMessages(answer?: string): WarningMessageStub {
    const windowApi = vscode.window as unknown as { showWarningMessage: WarningMessageFunction };
    const original = windowApi.showWarningMessage;
    const messages: string[] = [];

    windowApi.showWarningMessage = (message: string) => {
        messages.push(message);
        return Promise.resolve(answer);
    };

    return {
        messages,
        restore: () => {
            windowApi.showWarningMessage = original;
        },
    };
}
