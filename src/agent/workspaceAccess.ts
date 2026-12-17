/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as path from "path";
import { promises as fsPromises, Dirent, Stats } from "fs";
import { AgentToolError } from "./errors";
import { TOOL_NAMES } from "./toolNames";

const MAX_NAME_LENGTH = 255;
const MAX_REPORT_DEPTH = 6;
const MAX_LOG_FILES = 500;
const MAX_SCANNED_LOG_ENTRIES = 5000;
const MAX_SCANNED_REPORTS = 20000;
const MAX_SUGGESTED_NAMES = 20;

export interface LogFileInfo {
  name: string;
  sizeBytes: number;
  modifiedMs: number;
}

export interface ReportFileInfo {
  path: string;
  sizeBytes: number;
  modifiedMs: number;
}

export interface ReportListing {
  files: ReportFileInfo[];
  truncated: boolean;
}

interface PendingDirectory {
  directory: string;
  depth: number;
}

class NotFoundError extends AgentToolError {}

/**
 * Gives agent tools access to the log and report files of one Magento project
 * and to nothing else: log files are addressed by their plain name, reports by a
 * relative path, and every path is resolved with realpath and has to stay inside
 * var/log or var/report, so links and ".." cannot lead out of them.
 */
export class LogWorkspace {
  readonly logDirectory: string;
  readonly reportDirectory: string;

  constructor(magentoRoot: string) {
    this.logDirectory = path.join(magentoRoot, "var", "log");
    this.reportDirectory = path.join(magentoRoot, "var", "report");
  }

  async listLogFiles(): Promise<LogFileInfo[]> {
    const directory = await realDirectoryOrNull(this.logDirectory);
    if (!directory) {
      return [];
    }

    const entries = (await readEntries(directory))
      .filter((entry) => entry.isFile() && !entry.name.startsWith("."))
      .slice(0, MAX_SCANNED_LOG_ENTRIES);
    const infos = await Promise.all(
      entries.map((entry) => describeLogFile(directory, entry.name)),
    );

    return infos
      .filter((info): info is LogFileInfo => info !== null)
      .sort(byNewest)
      .slice(0, MAX_LOG_FILES);
  }

  async resolveLogFile(name: string): Promise<string> {
    const segments = toSegments(name, "log file name", 1);

    try {
      return await resolveInside(this.logDirectory, "var/log", segments);
    } catch (error) {
      throw error instanceof NotFoundError
        ? await this.withSuggestions(error)
        : error;
    }
  }

  async resolveReportFile(relativePath: string): Promise<string> {
    const segments = toSegments(relativePath, "report path", MAX_REPORT_DEPTH);
    return resolveInside(this.reportDirectory, "var/report", segments);
  }

  /**
   * Lists the newest report files. The whole directory tree is looked at, up to a
   * safety limit, so the newest reports are found even in a directory with
   * thousands of them.
   */
  async listReportFiles(maxFiles: number): Promise<ReportListing> {
    const root = await realDirectoryOrNull(this.reportDirectory);
    if (!root) {
      return { files: [], truncated: false };
    }

    const scan = await scanReports(root);
    const newest = scan.files.sort(byNewest);

    return {
      files: newest.slice(0, maxFiles),
      truncated: scan.limited || newest.length > maxFiles,
    };
  }

  private async withSuggestions(error: NotFoundError): Promise<AgentToolError> {
    const names = (await this.listLogFiles())
      .slice(0, MAX_SUGGESTED_NAMES)
      .map((file) => file.name);
    const suggestion = names.length
      ? ` Available log files: ${names.join(", ")}.`
      : " There are no log files in var/log.";

    return new AgentToolError(error.message + suggestion);
  }
}

interface ReportScan {
  files: ReportFileInfo[];
  limited: boolean;
}

async function scanReports(root: string): Promise<ReportScan> {
  const files: ReportFileInfo[] = [];
  const pending: PendingDirectory[] = [{ directory: root, depth: 0 }];

  for (let next = pending.shift(); next; next = pending.shift()) {
    if (files.length >= MAX_SCANNED_REPORTS) {
      return { files, limited: true };
    }
    files.push(...(await collectReports(root, next, pending)));
  }

  return { files, limited: false };
}

/**
 * Describes the report files of one directory and queues its subdirectories.
 */
async function collectReports(
  root: string,
  current: PendingDirectory,
  pending: PendingDirectory[],
): Promise<ReportFileInfo[]> {
  const filePaths: string[] = [];

  for (const entry of await readEntries(current.directory)) {
    if (entry.name.startsWith(".")) {
      continue;
    }

    const fullPath = path.join(current.directory, entry.name);
    if (entry.isDirectory() && current.depth + 1 < MAX_REPORT_DEPTH) {
      pending.push({ directory: fullPath, depth: current.depth + 1 });
    } else if (entry.isFile()) {
      filePaths.push(fullPath);
    }
  }

  const infos = await Promise.all(
    filePaths.map((fullPath) => describeReport(root, fullPath)),
  );
  return infos.filter((info): info is ReportFileInfo => info !== null);
}

function byNewest(a: { modifiedMs: number }, b: { modifiedMs: number }): number {
  return b.modifiedMs - a.modifiedMs;
}

async function resolveInside(
  directory: string,
  displayDirectory: string,
  segments: string[],
): Promise<string> {
  const shown = segments.join("/");
  const realDirectory = await realDirectoryOrNull(directory);
  if (!realDirectory) {
    throw new AgentToolError(
      `The directory ${displayDirectory} does not exist in this Magento project.`,
    );
  }

  const resolved = await realpathOrNull(path.join(realDirectory, ...segments));
  if (!resolved) {
    throw new NotFoundError(
      `"${shown}" does not exist in ${displayDirectory}. Use a name from ${TOOL_NAMES.listLogFiles} or ${TOOL_NAMES.listReports}.`,
    );
  }

  await requireReadableFile(realDirectory, resolved, shown, displayDirectory);
  return resolved;
}

async function requireReadableFile(
  realDirectory: string,
  resolved: string,
  shown: string,
  displayDirectory: string,
): Promise<void> {
  if (!isInside(realDirectory, resolved)) {
    throw new AgentToolError(
      `"${shown}" is not inside ${displayDirectory} and cannot be read.`,
    );
  }
  if (!(await statOrNull(resolved))?.isFile()) {
    throw new AgentToolError(`"${shown}" is not a regular file.`);
  }
}

function toSegments(input: unknown, label: string, maxDepth: number): string[] {
  if (
    typeof input !== "string" ||
    input.trim() === "" ||
    input.length > MAX_NAME_LENGTH ||
    input.includes("\0") ||
    path.posix.isAbsolute(input.trim()) ||
    path.win32.isAbsolute(input.trim())
  ) {
    throw invalidPath(label);
  }

  const segments = input.trim().split(/[\\/]/);
  if (segments.length > maxDepth || !segments.every(isSafeSegment)) {
    throw invalidPath(label);
  }

  return segments;
}

function isSafeSegment(segment: string): boolean {
  return segment !== "" && !segment.startsWith(".") && !segment.includes(":");
}

function invalidPath(label: string): AgentToolError {
  return new AgentToolError(
    `Invalid ${label}. Use a plain relative name exactly as returned by the list tools, without "..", a leading dot, drive letters or an absolute path.`,
  );
}

function isInside(directory: string, target: string): boolean {
  const relative = path.relative(directory, target);
  return (
    relative !== "" &&
    relative !== ".." &&
    !relative.startsWith(`..${path.sep}`) &&
    !path.isAbsolute(relative)
  );
}

async function describeLogFile(
  directory: string,
  name: string,
): Promise<LogFileInfo | null> {
  const stats = await statOrNull(path.join(directory, name));
  return stats?.isFile()
    ? { name, sizeBytes: stats.size, modifiedMs: stats.mtimeMs }
    : null;
}

async function describeReport(
  root: string,
  fullPath: string,
): Promise<ReportFileInfo | null> {
  const stats = await statOrNull(fullPath);
  if (!stats) {
    return null;
  }

  return {
    path: path.relative(root, fullPath).split(path.sep).join("/"),
    sizeBytes: stats.size,
    modifiedMs: stats.mtimeMs,
  };
}

async function readEntries(directory: string): Promise<Dirent[]> {
  return fsPromises
    .readdir(directory, { withFileTypes: true })
    .catch(() => []);
}

async function realDirectoryOrNull(directory: string): Promise<string | null> {
  const resolved = await realpathOrNull(directory);
  return resolved && (await statOrNull(resolved))?.isDirectory()
    ? resolved
    : null;
}

async function realpathOrNull(target: string): Promise<string | null> {
  return fsPromises.realpath(target).catch(() => null);
}

async function statOrNull(target: string): Promise<Stats | null> {
  return fsPromises.stat(target).catch(() => null);
}
