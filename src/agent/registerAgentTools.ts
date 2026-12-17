/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as vscode from "vscode";
import { AgentEnvironment, createVsCodeEnvironment } from "./environment";
import { TOOL_NAMES } from "./toolNames";
import { GetLogEntryTool } from "./tools/getLogEntry";
import { ListLogFilesTool } from "./tools/listLogFiles";
import { ListReportsTool } from "./tools/listReports";
import { ReadReportTool } from "./tools/readReport";
import { SearchLogEntriesTool } from "./tools/searchLogEntries";
import { SummarizeLogsTool } from "./tools/summarizeLogs";

function createTools(
  environment: AgentEnvironment,
): Array<[string, vscode.LanguageModelTool<object>]> {
  return [
    [TOOL_NAMES.listLogFiles, new ListLogFilesTool(environment)],
    [TOOL_NAMES.summarizeLogs, new SummarizeLogsTool(environment)],
    [TOOL_NAMES.searchLogEntries, new SearchLogEntriesTool(environment)],
    [TOOL_NAMES.getLogEntry, new GetLogEntryTool(environment)],
    [TOOL_NAMES.listReports, new ListReportsTool(environment)],
    [TOOL_NAMES.readReport, new ReadReportTool(environment)],
  ];
}

/**
 * Makes the read-only log tools available to agents such as GitHub Copilot. The tools
 * are declared in package.json under contributes.languageModelTools and are always
 * registered; each call checks trust, settings and the Magento project itself.
 */
export function registerAgentTools(
  context: vscode.ExtensionContext,
  environment: AgentEnvironment = createVsCodeEnvironment(),
): void {
  try {
    for (const [name, tool] of createTools(environment)) {
      context.subscriptions.push(vscode.lm.registerTool(name, tool));
    }
  } catch (error) {
    console.error("[Magento Log Viewer] Could not register agent tools:", error);
  }
}
