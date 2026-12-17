/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import { AgentToolError } from "./errors";
import { assertTextLogName, isArchiveName } from "./logFileKind";
import { SelectedLogFile } from "./logScan";
import { LogWorkspace } from "./workspaceAccess";

const LOG_DIRECTORY_PREFIX = /^(?:\.\/)?var\/log\//;

/**
 * Picks the log files a tool works on: the requested file, or when none is requested
 * the most recently changed files that can be read as text.
 */
export async function selectLogFiles(
  workspace: LogWorkspace,
  requested: string | undefined,
  maxFiles: number,
): Promise<SelectedLogFile[]> {
  if (requested !== undefined) {
    return [await resolveRequestedFile(workspace, requested)];
  }

  const selected = await selectNewestReadable(workspace, maxFiles);
  if (selected.length === 0) {
    throw new AgentToolError(
      "var/log contains no readable log files. If the user expects logs, ask them to check the setting magentoLogViewer.magentoRoot.",
    );
  }

  return selected;
}

async function selectNewestReadable(
  workspace: LogWorkspace,
  maxFiles: number,
): Promise<SelectedLogFile[]> {
  const candidates = (await workspace.listLogFiles())
    .filter((file) => !isArchiveName(file.name) && file.sizeBytes > 0)
    .slice(0, maxFiles);
  const resolved = await Promise.all(
    candidates.map((file) => resolveOrNull(workspace, file.name)),
  );

  return resolved.filter((file): file is SelectedLogFile => file !== null);
}

async function resolveRequestedFile(
  workspace: LogWorkspace,
  requested: string,
): Promise<SelectedLogFile> {
  const name = requested.trim().replace(LOG_DIRECTORY_PREFIX, "");
  assertTextLogName(name);

  return { name, path: await workspace.resolveLogFile(name) };
}

async function resolveOrNull(
  workspace: LogWorkspace,
  name: string,
): Promise<SelectedLogFile | null> {
  try {
    return { name, path: await workspace.resolveLogFile(name) };
  } catch {
    return null;
  }
}
