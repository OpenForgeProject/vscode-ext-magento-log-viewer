/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import * as vscode from 'vscode';
import { AgentEnvironment, AgentSettings } from '../../agent/environment';
import { LogWorkspace } from '../../agent/workspaceAccess';

export interface TestEnvironment extends AgentEnvironment {
    trusted: boolean;
    current: AgentSettings;
    magentoRoot: string | undefined;
    clock: number;
    logged: Array<{ message: string; error: unknown }>;
}

export function createTestEnvironment(magentoRoot: string | undefined): TestEnvironment {
    const environment: TestEnvironment = {
        trusted: true,
        current: { enabled: true, redactSensitiveData: true, confirmBeforeSharingLogContent: true, allowedLinkTargets: [] },
        magentoRoot,
        clock: Date.parse('2025-05-27T12:00:00Z'),
        logged: [],
        isWorkspaceTrusted: () => environment.trusted,
        settings: () => ({ ...environment.current }),
        resolveWorkspace: () =>
            environment.magentoRoot
                ? new LogWorkspace(environment.magentoRoot, { allowedTargets: environment.current.allowedLinkTargets })
                : undefined,
        now: () => environment.clock,
        logError: (message, error) => {
            environment.logged.push({ message, error });
        },
    };

    return environment;
}

export function createMagentoRoot(prefix: string): string {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
    fs.mkdirSync(path.join(root, 'var', 'log'), { recursive: true });
    fs.mkdirSync(path.join(root, 'var', 'report'), { recursive: true });
    return fs.realpathSync(root);
}

export function removeDirectory(directory: string): void {
    fs.rmSync(directory, { recursive: true, force: true });
}

export function neverCancelled(): vscode.CancellationToken {
    return new vscode.CancellationTokenSource().token;
}

/**
 * The text a user reads from a MarkdownString that was built with appendText.
 */
export function plainText(markdown: vscode.MarkdownString | string): string {
    const value = typeof markdown === 'string' ? markdown : markdown.value;
    return value.replace(/&nbsp;/g, ' ').replace(/\\([\s\S])/g, '$1');
}

export async function invokeToolText(
    tool: vscode.LanguageModelTool<object>,
    input: object = {},
    token: vscode.CancellationToken = neverCancelled(),
): Promise<string> {
    const result = await tool.invoke({ input, toolInvocationToken: undefined }, token);
    return (result as vscode.LanguageModelToolResult).content
        .map((part) => (part instanceof vscode.LanguageModelTextPart ? part.value : ''))
        .join('');
}
