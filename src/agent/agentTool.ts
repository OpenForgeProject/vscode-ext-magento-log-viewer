/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as vscode from "vscode";
import { AgentEnvironment, AgentSettings } from "./environment";
import { AgentToolError } from "./errors";
import { prepareLogText } from "./redaction";
import { LogWorkspace } from "./workspaceAccess";
import { createToolResult } from "./toolResult";

const MAX_DESCRIPTION_VALUE_CHARS = 80;
const CONFIRMATION_TITLE = "Share Magento log content with the AI model?";

export interface ToolRun {
  workspace: LogWorkspace;
  settings: AgentSettings;
  token: vscode.CancellationToken;
  nowMs: number;
  now: () => number;
}

/**
 * Cleans a model-supplied value and shortens it so it can be shown to the user on one
 * line: control characters are removed and line breaks become spaces, so the value
 * cannot add a paragraph of its own to a confirmation dialog.
 */
export function flattenForDisplay(value: string): string {
  const flat = prepareLogText(value, false).text.replace(/\s+/g, " ").trim();

  return flat.length > MAX_DESCRIPTION_VALUE_CHARS
    ? `${flat.slice(0, MAX_DESCRIPTION_VALUE_CHARS)}...`
    : flat;
}

export function quoteForDisplay(value: string): string {
  return `"${flattenForDisplay(value)}"`;
}

/**
 * Shared behaviour of all language model tools: the checks that have to pass before a
 * tool runs (trusted workspace, tool enabled, Magento project configured), parsing of
 * untrusted input, confirmation texts and errors that are written for the model.
 */
export abstract class AgentTool<TParsed>
  implements vscode.LanguageModelTool<object>
{
  protected abstract readonly sharesLogContent: boolean;

  constructor(protected readonly environment: AgentEnvironment) {}

  protected abstract parseInput(raw: unknown): TParsed;

  protected abstract describe(input: TParsed): string;

  protected abstract run(input: TParsed, run: ToolRun): Promise<object>;

  prepareInvocation(
    options: vscode.LanguageModelToolInvocationPrepareOptions<object>,
  ): vscode.PreparedToolInvocation {
    const description = this.describeSafely(options.input);
    const settings = this.environment.settings();

    return {
      invocationMessage: new vscode.MarkdownString().appendText(description),
      confirmationMessages:
        this.sharesLogContent && settings.confirmBeforeSharingLogContent
          ? this.confirmation(description, settings)
          : undefined,
    };
  }

  async invoke(
    options: vscode.LanguageModelToolInvocationOptions<object>,
    token: vscode.CancellationToken,
  ): Promise<vscode.LanguageModelToolResult> {
    try {
      const run = this.createRun(token);
      const input = this.parseInput(options.input);
      return createToolResult(await this.run(input, run));
    } catch (error) {
      throw this.toModelFacingError(error);
    }
  }

  private createRun(token: vscode.CancellationToken): ToolRun {
    const settings = this.checkedSettings();
    const workspace = this.environment.resolveWorkspace();
    if (!workspace) {
      throw new AgentToolError(
        'No Magento project is configured. Ask the user to confirm the project and set "magentoLogViewer.magentoRoot" to a directory that contains var/log.',
      );
    }

    return {
      workspace,
      settings,
      token,
      nowMs: this.environment.now(),
      now: () => this.environment.now(),
    };
  }

  private checkedSettings(): AgentSettings {
    if (!this.environment.isWorkspaceTrusted()) {
      throw new AgentToolError(
        "This workspace is not trusted, so Magento Log Viewer does not read log files. Ask the user to trust the workspace.",
      );
    }

    const settings = this.environment.settings();
    if (!settings.enabled) {
      throw new AgentToolError(
        'The user turned these tools off with the setting "magentoLogViewer.agentTools.enabled". Do not retry; tell the user how to turn them on.',
      );
    }

    return settings;
  }

  private describeSafely(rawInput: unknown): string {
    try {
      return this.describe(this.parseInput(rawInput));
    } catch {
      return "Reading Magento logs";
    }
  }

  private confirmation(
    description: string,
    settings: AgentSettings,
  ): vscode.LanguageModelToolConfirmationMessages {
    const masking = settings.redactSensitiveData
      ? "Passwords, tokens, cookies, email addresses and card numbers are masked before the text is shared."
      : "Masking of sensitive values is turned off: the text is shared as it is in the file.";

    return {
      title: CONFIRMATION_TITLE,
      message: new vscode.MarkdownString()
        .appendText(`${description}.`)
        .appendText("\n\n")
        .appendText(masking),
    };
  }

  private toModelFacingError(error: unknown): Error {
    if (
      error instanceof AgentToolError ||
      error instanceof vscode.CancellationError
    ) {
      return error;
    }

    this.environment.logError("Agent tool failed:", error);
    return new AgentToolError(
      "The tool failed unexpectedly. Try again with a narrower request; the details are in the extension host log.",
    );
  }
}
