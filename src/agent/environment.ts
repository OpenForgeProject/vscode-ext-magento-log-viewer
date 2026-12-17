/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as vscode from "vscode";
import { getEffectiveMagentoRoot } from "../helpers/config";
import { isValidPath } from "../helpers/pathUtils";
import { LogWorkspace } from "./workspaceAccess";

export interface AgentSettings {
  enabled: boolean;
  redactSensitiveData: boolean;
  confirmBeforeSharingLogContent: boolean;
}

/**
 * Everything a tool needs from the outside world. Tools receive it through their
 * constructor so tests can run them without a configured Magento project.
 */
export interface AgentEnvironment {
  isWorkspaceTrusted(): boolean;
  settings(): AgentSettings;
  resolveWorkspace(): LogWorkspace | undefined;
  now(): number;
  logError(message: string, error: unknown): void;
}

function primaryWorkspaceUri(): vscode.Uri | null {
  return vscode.workspace.workspaceFolders?.[0]?.uri ?? null;
}

function readSettings(): AgentSettings {
  const config = vscode.workspace.getConfiguration(
    "magentoLogViewer",
    primaryWorkspaceUri(),
  );

  return {
    enabled: config.get<boolean>("agentTools.enabled", true),
    redactSensitiveData: config.get<boolean>(
      "agentTools.redactSensitiveData",
      true,
    ),
    confirmBeforeSharingLogContent: config.get<boolean>(
      "agentTools.confirmBeforeSharingLogContent",
      true,
    ),
  };
}

function resolveConfiguredWorkspace(): LogWorkspace | undefined {
  const workspaceUri = primaryWorkspaceUri();
  const config = vscode.workspace.getConfiguration(
    "magentoLogViewer",
    workspaceUri,
  );
  if (config.get<string>("isMagentoProject") !== "Yes") {
    return undefined;
  }

  const magentoRoot = getEffectiveMagentoRoot(workspaceUri);
  return magentoRoot && isValidPath(magentoRoot)
    ? new LogWorkspace(magentoRoot)
    : undefined;
}

/**
 * The environment of the running extension. Settings and the Magento root are read on
 * every call, so changes in the settings apply to the next tool call without a reload.
 */
export function createVsCodeEnvironment(): AgentEnvironment {
  return {
    isWorkspaceTrusted: () => vscode.workspace.isTrusted,
    settings: readSettings,
    resolveWorkspace: resolveConfiguredWorkspace,
    now: () => Date.now(),
    logError: (message, error) =>
      console.error(`[Magento Log Viewer] ${message}`, error),
  };
}
