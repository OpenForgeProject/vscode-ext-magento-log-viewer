/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as fs from "fs";
import * as path from "path";
import * as vscode from "vscode";
import { getEffectiveMagentoRoot } from "../helpers/config";
import { isValidPath } from "../helpers/pathUtils";
import { AgentToolError } from "./errors";
import { LogWorkspace } from "./workspaceAccess";

export interface AgentSettings {
  enabled: boolean;
  redactSensitiveData: boolean;
  confirmBeforeSharingLogContent: boolean;
  allowedLinkTargets: string[];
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

export interface InspectedSetting<T> {
  defaultValue?: T;
  globalValue?: T;
  workspaceValue?: T;
  workspaceFolderValue?: T;
}

function primaryWorkspaceUri(): vscode.Uri | null {
  return vscode.workspace.workspaceFolders?.[0]?.uri ?? null;
}

function primaryConfiguration(): vscode.WorkspaceConfiguration {
  return vscode.workspace.getConfiguration(
    "magentoLogViewer",
    primaryWorkspaceUri(),
  );
}

/**
 * A project can switch the tools off for itself, but a value that comes with a project
 * never switches them on again when the user, or the default, turned them off.
 */
export function isEnabledIn(inspected: InspectedSetting<boolean> | undefined): boolean {
  return [
    inspected?.defaultValue,
    inspected?.globalValue,
    inspected?.workspaceValue,
    inspected?.workspaceFolderValue,
  ].every((value) => value !== false);
}

function readSettings(): AgentSettings {
  const config = primaryConfiguration();
  const targets = config.get<unknown[]>("agentTools.allowedLinkTargets", []);

  return {
    enabled: isEnabledIn(config.inspect<boolean>("agentTools.enabled")),
    redactSensitiveData: config.get<boolean>(
      "agentTools.redactSensitiveData",
      true,
    ),
    confirmBeforeSharingLogContent: config.get<boolean>(
      "agentTools.confirmBeforeSharingLogContent",
      true,
    ),
    allowedLinkTargets: targets.filter(
      (target): target is string => typeof target === "string",
    ),
  };
}

function realPathOrSelf(target: string): string {
  try {
    return fs.realpathSync(target);
  } catch {
    return target;
  }
}

function isInsideOrSame(folder: string, target: string): boolean {
  const relative = path.relative(folder, target);
  return (
    relative === "" ||
    (relative !== ".." &&
      !relative.startsWith(`..${path.sep}`) &&
      !path.isAbsolute(relative))
  );
}

/**
 * A Magento root that a project sets for itself has to be inside the workspace.
 * Otherwise a repository could point the tools at any directory of the machine. A
 * root from the user's own settings can be anywhere.
 */
export function assertRootIsAllowed(
  root: string,
  workspaceFolders: readonly string[],
  setByWorkspace: boolean,
): void {
  if (!setByWorkspace) {
    return;
  }

  const realRoot = realPathOrSelf(root);
  const isInside = workspaceFolders.some((folder) =>
    isInsideOrSame(realPathOrSelf(folder), realRoot),
  );
  if (!isInside) {
    throw new AgentToolError(
      'The Magento root is set by this workspace and points outside of it, so it is not read. Ask the user to set "magentoLogViewer.magentoRoot" in their user settings if the project is really somewhere else.',
    );
  }
}

function resolveConfiguredWorkspace(): LogWorkspace | undefined {
  const workspaceUri = primaryWorkspaceUri();
  const config = primaryConfiguration();
  if (config.get<string>("isMagentoProject") !== "Yes") {
    return undefined;
  }

  const magentoRoot = getEffectiveMagentoRoot(workspaceUri);
  if (!magentoRoot || !isValidPath(magentoRoot)) {
    return undefined;
  }

  const inspected = config.inspect<string>("magentoRoot");
  assertRootIsAllowed(
    magentoRoot,
    (vscode.workspace.workspaceFolders ?? []).map((folder) => folder.uri.fsPath),
    inspected?.workspaceValue !== undefined ||
      inspected?.workspaceFolderValue !== undefined,
  );

  return new LogWorkspace(magentoRoot, {
    allowedTargets: readSettings().allowedLinkTargets,
  });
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
