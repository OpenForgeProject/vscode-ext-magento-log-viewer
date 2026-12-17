/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-2026 OpenForge Project Contributors
 */

import * as vscode from "vscode";

const TAILED_FILES_STATE_KEY = "tailedFiles";

export interface PersistedTailedFile {
  filePath: string;
}

export async function saveTailedFilesState(
  context: vscode.ExtensionContext,
  filePaths: string[],
): Promise<void> {
  const state: PersistedTailedFile[] = filePaths.map((filePath) => ({
    filePath,
  }));

  await context.workspaceState.update(TAILED_FILES_STATE_KEY, state);
}

export async function restoreTailedFilesState(
  context: vscode.ExtensionContext,
  startTailing: (filePath: string) => Promise<boolean>,
): Promise<void> {
  const workspaceUri = vscode.workspace.workspaceFolders?.[0]?.uri || null;
  const config = vscode.workspace.getConfiguration(
    "magentoLogViewer",
    workspaceUri,
  );
  const persistAcrossSessions = config.get<boolean>(
    "tailingPersistAcrossSessions",
    false,
  );

  if (!persistAcrossSessions) {
    return;
  }

  const state = context.workspaceState.get<PersistedTailedFile[]>(
    TAILED_FILES_STATE_KEY,
  );

  if (state && state.length > 0) {
    for (const item of state) {
      await startTailing(item.filePath);
    }

    vscode.window.showInformationMessage(
      `📡 Restored tailing for ${state.length} file(s)`,
    );
  }
}
