/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as assert from 'assert';
import * as vscode from 'vscode';
import { AgentTool, quoteForDisplay, ToolRun } from '../agent/agentTool';
import { AgentEnvironment } from '../agent/environment';
import { AgentToolError } from '../agent/errors';
import { asToolInput, optionalBoolean, optionalInteger, optionalString, requiredString } from '../agent/toolInput';
import { createToolResult, MAX_RESULT_CHARS, takeWithinBudget } from '../agent/toolResult';
import { createTestEnvironment, invokeToolText, neverCancelled, plainText, TestEnvironment } from './support/agentEnvironment';

interface EchoInput {
    text: string;
}

class EchoTool extends AgentTool<EchoInput> {
    protected readonly sharesLogContent: boolean;
    runs = 0;
    behaviour: (run: ToolRun) => Promise<object> = async () => ({ ok: true });

    constructor(environment: AgentEnvironment, sharesLogContent: boolean) {
        super(environment);
        this.sharesLogContent = sharesLogContent;
    }

    protected parseInput(raw: unknown): EchoInput {
        return { text: requiredString(asToolInput(raw), 'text', 100) };
    }

    protected describe(input: EchoInput): string {
        return `Echoing ${quoteForDisplay(input.text)}`;
    }

    protected async run(_input: EchoInput, run: ToolRun): Promise<object> {
        this.runs++;
        return this.behaviour(run);
    }
}

suite('Agent Tool Base Test Suite', () => {
    let environment: TestEnvironment;
    let tool: EchoTool;

    setup(() => {
        environment = createTestEnvironment('/tmp/example-magento-root');
        tool = new EchoTool(environment, true);
    });

    const failsWith = (action: Promise<unknown>, pattern: RegExp) =>
        assert.rejects(action, (error: unknown) => error instanceof AgentToolError && pattern.test(error.message));

    suite('checks before a tool runs', () => {
        test('runs when the workspace is trusted, the tools are enabled and a project is configured', async () => {
            assert.deepStrictEqual(JSON.parse(await invokeToolText(tool, { text: 'x' })), { ok: true });
            assert.strictEqual(tool.runs, 1);
        });

        test('refuses in an untrusted workspace without running the tool', async () => {
            environment.trusted = false;
            await failsWith(invokeToolText(tool, { text: 'x' }), /not trusted/);
            assert.strictEqual(tool.runs, 0);
        });

        test('refuses when the user turned the tools off and tells the model not to retry', async () => {
            environment.current.enabled = false;
            await failsWith(invokeToolText(tool, { text: 'x' }), /agentTools\.enabled[\s\S]*Do not retry/);
            assert.strictEqual(tool.runs, 0);
        });

        test('refuses without a Magento project and names the setting to fix', async () => {
            environment.magentoRoot = undefined;
            await failsWith(invokeToolText(tool, { text: 'x' }), /magentoLogViewer\.magentoRoot/);
            assert.strictEqual(tool.runs, 0);
        });

        test('reads settings on every call so a change applies without a reload', async () => {
            await invokeToolText(tool, { text: 'x' });
            environment.current.enabled = false;
            await failsWith(invokeToolText(tool, { text: 'x' }), /agentTools\.enabled/);
            environment.current.enabled = true;
            await invokeToolText(tool, { text: 'x' });
            assert.strictEqual(tool.runs, 2);
        });

        test('hands the settings and the clock of the environment to the tool', async () => {
            tool.behaviour = async (run) => ({ redact: run.settings.redactSensitiveData, nowMs: run.nowMs });
            const result = JSON.parse(await invokeToolText(tool, { text: 'x' }));
            assert.deepStrictEqual(result, { redact: true, nowMs: environment.clock });
        });
    });

    suite('errors', () => {
        test('invalid input is reported to the model as a tool error', async () => {
            await failsWith(invokeToolText(tool, {}), /"text" is required/);
            await failsWith(invokeToolText(tool, { text: 5 }), /has to be a string/);
            await failsWith(invokeToolText(tool, 'text' as unknown as object), /JSON object/);
        });

        test('an unexpected error is replaced by a generic message without internal details', async () => {
            tool.behaviour = async () => {
                throw new Error('EACCES: permission denied, open /Users/secret/project/var/log/system.log');
            };

            await assert.rejects(invokeToolText(tool, { text: 'x' }), (error: unknown) => {
                assert.ok(error instanceof AgentToolError);
                assert.ok(!/secret|EACCES|\/Users/.test(error.message));
                assert.ok(/unexpectedly/.test(error.message));
                return true;
            });
            assert.strictEqual(environment.logged.length, 1);
            assert.ok(String(environment.logged[0].error).includes('EACCES'));
        });

        test('a tool error keeps its message and a cancellation passes through unchanged', async () => {
            tool.behaviour = async () => {
                throw new AgentToolError('Use a name from the list.');
            };
            await failsWith(invokeToolText(tool, { text: 'x' }), /^Use a name from the list\.$/);

            tool.behaviour = async () => {
                throw new vscode.CancellationError();
            };
            await assert.rejects(invokeToolText(tool, { text: 'x' }), vscode.CancellationError);
            assert.strictEqual(environment.logged.length, 0);
        });
    });

    suite('confirmation', () => {
        const prepare = (target: EchoTool, text = 'payment') =>
            target.prepareInvocation({ input: { text } }) as vscode.PreparedToolInvocation;

        test('asks for confirmation before log content is shared and states the masking', () => {
            const prepared = prepare(tool);
            const message = plainText(prepared.confirmationMessages?.message as vscode.MarkdownString);
            assert.ok(message.includes('Echoing "payment"'));
            assert.ok(/masked/.test(message));
            assert.ok(prepared.confirmationMessages?.title);
        });

        test('warns when masking is turned off', () => {
            environment.current.redactSensitiveData = false;
            const message = plainText(prepare(tool).confirmationMessages?.message as vscode.MarkdownString);
            assert.ok(/Masking of sensitive values is turned off/.test(message));
        });

        test('does not ask when the user turned confirmation off', () => {
            environment.current.confirmBeforeSharingLogContent = false;
            assert.strictEqual(prepare(tool).confirmationMessages, undefined);
        });

        test('does not ask for tools that return no log content', () => {
            assert.strictEqual(prepare(new EchoTool(environment, false)).confirmationMessages, undefined);
        });

        test('shows model supplied text as plain text, not as markdown', () => {
            const prepared = prepare(tool, '[click](https://evil.example) **bold** `code`');
            const shown = [
                (prepared.invocationMessage as vscode.MarkdownString).value,
                (prepared.confirmationMessages?.message as vscode.MarkdownString).value,
            ];
            shown.forEach((value) => {
                assert.ok(!value.includes('[click](https://evil.example)'), value);
                assert.ok(!value.includes('**bold**'), value);
            });
        });

        test('shortens long values and still describes the call for invalid input', () => {
            assert.strictEqual(quoteForDisplay('a\n  b'), '"a b"');
            assert.ok(quoteForDisplay('x'.repeat(500)).length < 100);
            const prepared = tool.prepareInvocation({ input: { text: 5 } }) as vscode.PreparedToolInvocation;
            assert.ok((prepared.invocationMessage as vscode.MarkdownString).value.length > 0);
        });
    });

    suite('input parsing', () => {
        test('treats missing input as empty and refuses arrays and primitives', () => {
            assert.deepStrictEqual(asToolInput(undefined), {});
            assert.deepStrictEqual(asToolInput(null), {});
            assert.throws(() => asToolInput([]), AgentToolError);
            assert.throws(() => asToolInput('x'), AgentToolError);
            assert.throws(() => asToolInput(3), AgentToolError);
        });

        test('reads strings with a length limit and ignores empty ones', () => {
            assert.strictEqual(optionalString({ a: 'abc' }, 'a', 5), 'abc');
            assert.strictEqual(optionalString({ a: '' }, 'a', 5), undefined);
            assert.strictEqual(optionalString({}, 'a', 5), undefined);
            assert.throws(() => optionalString({ a: 'abcdef' }, 'a', 5), /too long/);
            assert.throws(() => optionalString({ a: 1 }, 'a', 5), /string/);
            assert.throws(() => requiredString({ a: '  ' }, 'a', 5), /required/);
        });

        test('reads whole numbers inside a range with a fallback', () => {
            const rule = { min: 1, max: 100, fallback: 20 };
            assert.strictEqual(optionalInteger({}, 'limit', rule), 20);
            assert.strictEqual(optionalInteger({ limit: 5 }, 'limit', rule), 5);
            [0, 101, 1.5, '5', NaN, Infinity].forEach((value) => {
                assert.throws(() => optionalInteger({ limit: value }, 'limit', rule), AgentToolError);
            });
        });

        test('reads booleans strictly', () => {
            assert.strictEqual(optionalBoolean({}, 'flag', true), true);
            assert.strictEqual(optionalBoolean({ flag: false }, 'flag', true), false);
            assert.throws(() => optionalBoolean({ flag: 'false' }, 'flag', true), AgentToolError);
        });
    });

    suite('result size', () => {
        test('keeps the items that fit into the budget and counts the rest', () => {
            const items = Array.from({ length: 10 }, (_, index) => ({ n: index, text: 'x'.repeat(20) }));
            const perItem = JSON.stringify(items[0]).length + 1;
            const { kept, omitted } = takeWithinBudget(items, perItem * 4 + 1);
            assert.strictEqual(kept.length, 4);
            assert.strictEqual(omitted, 6);
            assert.deepStrictEqual(kept, items.slice(0, 4));
        });

        test('keeps nothing when a single item is larger than the budget', () => {
            assert.deepStrictEqual(takeWithinBudget([{ text: 'x'.repeat(100) }], 10), { kept: [], omitted: 1 });
        });

        test('cuts an oversized payload as a safety net and marks the cut', () => {
            const result = createToolResult({ text: 'x'.repeat(MAX_RESULT_CHARS * 2) });
            const text = (result.content[0] as vscode.LanguageModelTextPart).value;
            assert.ok(text.length <= MAX_RESULT_CHARS);
            assert.ok(text.endsWith('[output cut]"'));
        });

        test('leaves a payload within the limit untouched', () => {
            const text = (createToolResult({ a: 1 }).content[0] as vscode.LanguageModelTextPart).value;
            assert.strictEqual(text, '{"a":1}');
        });
    });
});
