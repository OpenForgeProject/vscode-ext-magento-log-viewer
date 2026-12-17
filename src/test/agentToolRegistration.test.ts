/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as assert from 'assert';
import * as vscode from 'vscode';
import { TOOL_NAMES } from '../agent/toolNames';

interface DeclaredTool {
    name: string;
    toolReferenceName?: string;
    displayName: string;
    modelDescription: string;
    when?: string;
    tags?: string[];
    inputSchema?: { type: string; additionalProperties?: boolean; properties?: Record<string, unknown> };
}

suite('Agent Tool Registration Test Suite', () => {
    const extension = vscode.extensions.getExtension('MathiasElle.magento-log-viewer');
    const declared: DeclaredTool[] = extension?.packageJSON.contributes.languageModelTools ?? [];
    const knownNames = Object.values<string>(TOOL_NAMES);
    const sections: Array<{ properties: Record<string, { default: unknown; scope: string }> }> =
        extension?.packageJSON.contributes.configuration ?? [];
    const setting = (key: string) => sections.map((section) => section.properties[key]).find(Boolean);

    suiteSetup(async () => {
        await extension?.activate();
    });

    test('declares only tools that the code knows', () => {
        assert.ok(declared.length > 0);
        declared.forEach((tool) => assert.ok(knownNames.includes(tool.name), tool.name));
    });

    test('declares every tool that the code registers, each with a reference name for prompts', () => {
        assert.deepStrictEqual(declared.map((tool) => tool.name).sort(), [...knownNames].sort());
        declared.forEach((tool) => assert.ok(tool.toolReferenceName, tool.name));
        assert.strictEqual(new Set(declared.map((tool) => tool.toolReferenceName)).size, declared.length);
    });

    test('follows the naming rules of VS Code', () => {
        declared.forEach((tool) => {
            assert.ok(/^[\w-]+$/.test(tool.name), tool.name);
            assert.ok(!/^(copilot_|vscode_)/.test(tool.name), tool.name);
            assert.ok(!tool.toolReferenceName || /^[\w-]+$/.test(tool.toolReferenceName), tool.name);
            (tool.tags ?? []).forEach((tag) => assert.ok(!/^(copilot_|vscode_)/.test(tag), tag));
        });
    });

    test('hides every tool unless the workspace is trusted, the tools are enabled and a project is known', () => {
        declared.forEach((tool) => {
            ['isWorkspaceTrusted', 'config.magentoLogViewer.agentTools.enabled', 'magentoLogViewer.hasMagentoRoot'].forEach(
                (condition) => assert.ok(tool.when?.includes(condition), `${tool.name} misses ${condition}`),
            );
        });
    });

    test('describes every tool for the model and accepts only the documented parameters', () => {
        declared.forEach((tool) => {
            assert.ok(tool.modelDescription.length > 80, tool.name);
            assert.ok(tool.displayName.length > 0, tool.name);
            assert.strictEqual(tool.inputSchema?.type, 'object', tool.name);
            assert.strictEqual(tool.inputSchema?.additionalProperties, false, tool.name);
        });
    });

    test('declares the settings that the tools read and turns them on by default', () => {
        ['enabled', 'redactSensitiveData', 'confirmBeforeSharingLogContent'].forEach((name) => {
            assert.strictEqual(setting(`magentoLogViewer.agentTools.${name}`)?.default, true, name);
        });
    });

    test('keeps the safety settings out of reach of a project', () => {
        assert.strictEqual(setting('magentoLogViewer.agentTools.redactSensitiveData')?.scope, 'application');
        assert.strictEqual(setting('magentoLogViewer.agentTools.confirmBeforeSharingLogContent')?.scope, 'application');
        assert.strictEqual(setting('magentoLogViewer.agentTools.allowedLinkTargets')?.scope, 'application');
    });

    test('allows no link target by default', () => {
        assert.deepStrictEqual(setting('magentoLogViewer.agentTools.allowedLinkTargets')?.default, []);
    });

    test('registers the declared tools when the extension starts', async () => {
        for (const tool of declared) {
            await assert.rejects(
                Promise.resolve(vscode.lm.invokeTool(tool.name, { input: {}, toolInvocationToken: undefined })),
                (error: Error) => /Magento project|trusted|turned these tools off/.test(error.message),
                `${tool.name} is not registered or fails with an unexpected error`,
            );
        }
    });
});
