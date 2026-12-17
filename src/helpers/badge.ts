/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-2026 OpenForge Project Contributors
 */

import * as vscode from "vscode";
import * as path from "path";
import { pathExistsAsync, countFilesInDirectoryAsync } from "./pathUtils";
import { SingleFlightRunner } from "./singleFlight";
import { LogViewerProvider, ReportViewerProvider } from "../logViewer";

const BADGE_UPDATE_DEBOUNCE_MS = 200;

/**
 * Keeps the badge of the tree view and the "has log files" context in sync with
 * the number of log entries and report files. Returns a disposable that stops all updates.
 */
export function updateBadge(
  treeView: vscode.TreeView<unknown>,
  logViewerProvider: LogViewerProvider,
  reportViewerProvider: ReportViewerProvider,
  magentoRoot: string,
): vscode.Disposable {
  const runner = new SingleFlightRunner(
    () => countLogEntriesAndReports(logViewerProvider, magentoRoot),
    (totalEntries) => showBadge(treeView, totalEntries),
  );
  const runUpdate = () => runner.run().catch(console.error);

  let debounceTimer: NodeJS.Timeout | undefined;
  const scheduleUpdate = () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(runUpdate, BADGE_UPDATE_DEBOUNCE_MS);
  };

  const subscriptions = [
    logViewerProvider.onDidChangeTreeData(scheduleUpdate),
    reportViewerProvider.onDidChangeTreeData(scheduleUpdate),
  ];
  runUpdate();

  vscode.commands.executeCommand("setContext", "magentoLogViewerBadge", 0);

  return new vscode.Disposable(() => {
    clearTimeout(debounceTimer);
    runner.dispose();
    subscriptions.forEach((subscription) => subscription.dispose());
  });
}

function showBadge(
  treeView: vscode.TreeView<unknown>,
  totalEntries: number,
): void {
  treeView.badge = {
    value: totalEntries,
    tooltip: `${totalEntries} log and report entries`,
  };
  vscode.commands.executeCommand(
    "setContext",
    "magentoLogViewer.hasLogFiles",
    totalEntries > 0,
  );
}

async function countLogEntriesAndReports(
  logViewerProvider: LogViewerProvider,
  magentoRoot: string,
): Promise<number> {
  const logPath = path.join(magentoRoot, "var", "log");
  const reportPath = path.join(magentoRoot, "var", "report");

  const [logEntries, reportFiles] = await Promise.all([
    countLogEntries(logViewerProvider, logPath),
    countReportFiles(reportPath),
  ]);

  return logEntries + reportFiles;
}

async function countLogEntries(
  logViewerProvider: LogViewerProvider,
  logPath: string,
): Promise<number> {
  if (!(await pathExistsAsync(logPath))) {
    return 0;
  }

  const logFiles = await logViewerProvider.getLogFilesWithoutUpdatingBadge(
    logPath,
  );
  return logFiles.reduce((count, file) => count + file.entryCount, 0);
}

async function countReportFiles(reportPath: string): Promise<number> {
  try {
    return await countFilesInDirectoryAsync(reportPath);
  } catch (error) {
    console.error("Error counting report files:", error);
    return 0;
  }
}
