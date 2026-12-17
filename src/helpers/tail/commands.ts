/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as vscode from "vscode";
import { LogItem, getLogItemFilePath } from "../../logItem";
import { LogViewerProvider } from "../../logViewer";
import { showErrorMessage } from "../messages";
import { TailingManager } from "./manager";

/**
 * Creates the tailing manager for a log viewer, connects it to the provider,
 * registers the tailing commands and restores previously tailed files.
 */
export function activateTailing(
  context: vscode.ExtensionContext,
  logViewerProvider: LogViewerProvider,
): TailingManager {
  const tailingManager = new TailingManager(
    context,
    (filePath, newLines, startLine) =>
      logViewerProvider.appendNewEntries(filePath, newLines, startLine),
    () => logViewerProvider.refresh(),
  );

  logViewerProvider.setTailingManager(tailingManager);
  context.subscriptions.push(
    tailingManager,
    ...registerTailingCommands(tailingManager),
  );

  tailingManager.restoreState().catch((error) => {
    console.error("Error restoring tailing state:", error);
  });

  return tailingManager;
}

function registerTailingCommands(
  tailingManager: TailingManager,
): vscode.Disposable[] {
  return [
    vscode.commands.registerCommand(
      "magento-log-viewer.startTailing",
      async (logItem?: LogItem) => {
        const filePath = getLogItemFilePath(logItem);
        if (!filePath) {
          showErrorMessage("Unable to determine file path for tailing");
          return;
        }
        await tailingManager.startTailing(filePath);
      },
    ),
    vscode.commands.registerCommand(
      "magento-log-viewer.stopTailing",
      (logItem?: LogItem) => {
        const filePath = getLogItemFilePath(logItem);
        if (filePath) {
          tailingManager.stopTailing(filePath);
        }
      },
    ),
    vscode.commands.registerCommand("magento-log-viewer.stopAllTailing", () =>
      tailingManager.stopAllTailing(),
    ),
    vscode.commands.registerCommand(
      "magento-log-viewer.toggleTailing",
      async (logItem?: LogItem) => {
        const filePath = getLogItemFilePath(logItem);
        if (!filePath) {
          return;
        }

        if (tailingManager.isTailing(filePath)) {
          tailingManager.stopTailing(filePath);
        } else {
          await tailingManager.startTailing(filePath);
        }
      },
    ),
  ];
}
