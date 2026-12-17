/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import { countLogEntriesAsync } from "../../helpers/caching";
import { AgentTool, ToolRun } from "../agentTool";
import { formatByteSize, isArchiveName } from "../logFileKind";
import { mapWithLimit } from "../mapWithLimit";
import { asToolInput } from "../toolInput";
import { TOOL_NAMES } from "../toolNames";
import { takeWithinBudget } from "../toolResult";
import { LogFileInfo, LogWorkspace } from "../workspaceAccess";

const MAX_LISTED_FILES = 200;
const MAX_COUNTED_FILES = 40;
const MAX_COUNTED_FILE_BYTES = 64 * 1024 * 1024;
const MAX_COUNTED_TOTAL_BYTES = 256 * 1024 * 1024;
const COUNT_CONCURRENCY = 4;
const LIST_BUDGET_CHARS = 20000;

interface LogFileSummary {
  name: string;
  size: string;
  sizeBytes: number;
  modified: string;
  readable: boolean;
  entries?: number;
  note?: string;
}

/**
 * Lists the files in var/log with size, last change and entry count. It returns
 * metadata only, never log content.
 */
export class ListLogFilesTool extends AgentTool<Record<string, never>> {
  protected readonly sharesLogContent = false;

  protected parseInput(raw: unknown): Record<string, never> {
    asToolInput(raw);
    return {};
  }

  protected describe(): string {
    return "Listing the Magento log files";
  }

  protected async run(
    _input: Record<string, never>,
    run: ToolRun,
  ): Promise<object> {
    const files = await run.workspace.listLogFiles();
    const summaries = await summarizeFiles(
      files.slice(0, MAX_LISTED_FILES),
      run,
    );
    const { kept } = takeWithinBudget(summaries, LIST_BUDGET_CHARS);

    return {
      directory: "var/log",
      totalFiles: files.length,
      files: kept,
      omittedFiles: files.length - kept.length,
      hint: createHint(files.length),
    };
  }
}

function summarizeFiles(
  files: LogFileInfo[],
  run: ToolRun,
): Promise<LogFileSummary[]> {
  const toCount = chooseFilesToCount(files);

  return mapWithLimit(files, COUNT_CONCURRENCY, run.token, (file) =>
    summarizeFile(file, toCount.has(file.name), run.workspace),
  );
}

/**
 * Counting reads a whole file, so only the newest files of moderate size are counted,
 * and only up to a total number of bytes.
 */
function chooseFilesToCount(files: LogFileInfo[]): Set<string> {
  const chosen = new Set<string>();
  let bytes = 0;

  for (const file of files.slice(0, MAX_COUNTED_FILES)) {
    if (isArchiveName(file.name) || file.sizeBytes > MAX_COUNTED_FILE_BYTES) {
      continue;
    }
    if (bytes + file.sizeBytes > MAX_COUNTED_TOTAL_BYTES) {
      break;
    }
    bytes += file.sizeBytes;
    chosen.add(file.name);
  }

  return chosen;
}

function describeFile(file: LogFileInfo): LogFileSummary {
  return {
    name: file.name,
    size: formatByteSize(file.sizeBytes),
    sizeBytes: file.sizeBytes,
    modified: new Date(file.modifiedMs).toISOString(),
    readable: true,
  };
}

function markUnreadable(summary: LogFileSummary, note: string): LogFileSummary {
  return { ...summary, readable: false, note };
}

async function summarizeFile(
  file: LogFileInfo,
  countEntries: boolean,
  workspace: LogWorkspace,
): Promise<LogFileSummary> {
  const summary = describeFile(file);
  if (isArchiveName(file.name)) {
    return markUnreadable(summary, "compressed archive");
  }

  const resolved = await workspace.resolveLogFile(file.name).catch(() => undefined);
  if (!resolved) {
    return markUnreadable(summary, "cannot be read");
  }

  if (countEntries) {
    summary.entries = await countLogEntriesAsync(resolved).catch(() => undefined);
  }

  return summary;
}

function createHint(totalFiles: number): string {
  if (totalFiles === 0) {
    return "var/log contains no files. If the user expects logs, ask them to check the setting magentoLogViewer.magentoRoot.";
  }

  return `Next: ${TOOL_NAMES.summarizeLogs} groups recurring problems, ${TOOL_NAMES.searchLogEntries} finds entries, ${TOOL_NAMES.getLogEntry} shows one entry with its context. Files are sorted by last change, newest first; entries is missing for very large or unreadable files.`;
}
