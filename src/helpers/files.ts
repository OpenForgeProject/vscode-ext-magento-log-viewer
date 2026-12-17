/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-2026 OpenForge Project Contributors
 */

import * as vscode from "vscode";
import * as fs from "fs";
import { promises as fsPromises } from "fs";
import * as path from "path";
import { showInformationMessage, showErrorMessage } from "./messages";
import { pathExistsAsync } from "./pathUtils";
import { invalidateFileCache } from "./caching";
import { LogViewerProvider, ReportViewerProvider } from "../logViewer";

// Opens a file in the editor at the specified line number.
export function openFile(filePath: string, lineNumber?: number): void {
  try {
    if (typeof filePath !== "string" || !filePath) {
      showErrorMessage("Cannot open file: Invalid file path");
      return;
    }

    // Check if the path is absolute or just contains a line number like "/20"
    if (
      filePath.startsWith("/") &&
      !filePath.includes("/var/log/") &&
      !filePath.includes("/var/report/")
    ) {
      // Possibly only a line number was specified, e.g. "/20"
      const possibleLineNumber = parseInt(filePath.substring(1));
      if (!isNaN(possibleLineNumber)) {
        // We have a valid line number, but no file path
        showErrorMessage(
          `Cannot open file: Only a line number (${possibleLineNumber}) was specified, but no file path`,
        );
        return;
      }
    }

    // Make sure the path exists
    if (!fs.existsSync(filePath)) {
      showErrorMessage(`Cannot open file: File does not exist: ${filePath}`);
      return;
    }

    const options: vscode.TextDocumentShowOptions =
      lineNumber !== undefined && typeof lineNumber === "number"
        ? {
            selection: new vscode.Range(
              new vscode.Position(lineNumber, 0),
              new vscode.Position(lineNumber, 0),
            ),
          }
        : {};

    vscode.window.showTextDocument(vscode.Uri.file(filePath), options);
  } catch (error) {
    showErrorMessage(
      `Error opening file: ${error instanceof Error ? error.message : String(error)}`,
    );
    console.error("Error opening file:", error);
  }
}

interface DeletionResult {
  deleted: number;
  failed: string[];
}

interface ClearDirectoryOptions {
  label: string;
  directory: string;
  recursive: boolean;
  refresh: () => void;
}

// Clears all log files in the Magento log directory.
export async function clearAllLogFiles(
  logViewerProvider: LogViewerProvider,
  magentoRoot: string,
): Promise<void> {
  await clearDirectory({
    label: "log",
    directory: path.join(magentoRoot, "var", "log"),
    recursive: false,
    refresh: () => logViewerProvider.refresh(),
  });
}

// Clears all report files in the Magento report directory.
export async function clearAllReportFiles(
  reportViewerProvider: ReportViewerProvider,
  magentoRoot: string,
): Promise<void> {
  await clearDirectory({
    label: "report",
    directory: path.join(magentoRoot, "var", "report"),
    recursive: true,
    refresh: () => reportViewerProvider.refresh(),
  });
}

async function clearDirectory(options: ClearDirectoryOptions): Promise<void> {
  const { label, directory } = options;
  const answer = await vscode.window.showWarningMessage(
    `Are you sure you want to delete all ${label} files?`,
    "Yes",
    "No",
  );
  if (answer !== "Yes") {
    return;
  }

  if (!(await pathExistsAsync(directory))) {
    showInformationMessage(`No ${label} files found to clear.`);
    return;
  }

  const result = await deleteFilesInDirectory(directory, options.recursive);
  options.refresh();
  showDeletionResult(label, result);
}

async function deleteFilesInDirectory(
  directory: string,
  recursive: boolean,
): Promise<DeletionResult> {
  const result: DeletionResult = { deleted: 0, failed: [] };
  const entries = await fsPromises
    .readdir(directory, { withFileTypes: true })
    .catch(() => null);
  if (!entries) {
    return { deleted: 0, failed: [directory] };
  }

  for (const entry of entries) {
    await deleteEntry(path.join(directory, entry.name), entry, recursive, result);
  }

  return result;
}

async function deleteEntry(
  entryPath: string,
  entry: fs.Dirent,
  recursive: boolean,
  result: DeletionResult,
): Promise<void> {
  if (!entry.isDirectory()) {
    await deleteFile(entryPath, result);
    return;
  }

  if (recursive) {
    mergeDeletionResult(result, await deleteFilesInDirectory(entryPath, true));
    await fsPromises.rmdir(entryPath).catch(() => undefined);
  }
}

async function deleteFile(filePath: string, result: DeletionResult): Promise<void> {
  try {
    await fsPromises.unlink(filePath);
    invalidateFileCache(filePath);
    result.deleted++;
  } catch (error) {
    console.error(`Failed to delete ${filePath}:`, error);
    result.failed.push(filePath);
  }
}

function mergeDeletionResult(target: DeletionResult, source: DeletionResult): void {
  target.deleted += source.deleted;
  target.failed.push(...source.failed);
}

function showDeletionResult(label: string, result: DeletionResult): void {
  if (result.failed.length === 0) {
    showInformationMessage(`All ${label} files have been cleared.`);
    return;
  }

  const names = result.failed.slice(0, 3).map((file) => path.basename(file));
  const more = result.failed.length > names.length ? ", ..." : "";
  vscode.window.showWarningMessage(
    `Deleted ${result.deleted} ${label} file(s), but ${result.failed.length} could not be deleted: ${names.join(", ")}${more}`,
  );
}

// Deletes a report file.
export function deleteReportFile(filePath: string): void {
  try {
    fs.unlinkSync(filePath);
    showInformationMessage(`Report file ${filePath} deleted successfully.`);
  } catch (error) {
    showErrorMessage(
      `Failed to delete report file ${filePath}: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

// Shows a dialog to select a log file when no path is provided (async version)
export async function handleOpenFileWithoutPathAsync(
  magentoRoot: string,
  lineNumber?: number,
): Promise<void> {
  try {
    // Collect log and report files asynchronously
    const logPath = path.join(magentoRoot, "var", "log");
    const reportPath = path.join(magentoRoot, "var", "report");
    const logFiles: string[] = [];
    const reportFiles: string[] = [];

    // Check directories and read files in parallel
    const [logExists, reportExists] = await Promise.all([
      pathExistsAsync(logPath),
      pathExistsAsync(reportPath),
    ]);

    const fileReadPromises: Promise<void>[] = [];

    if (logExists) {
      fileReadPromises.push(
        fsPromises
          .readdir(logPath)
          .then((files) => {
            return Promise.all(
              files.map(async (file) => {
                const filePath = path.join(logPath, file);
                const stats = await fsPromises.stat(filePath);
                if (stats.isFile()) {
                  logFiles.push(filePath);
                }
              }),
            );
          })
          .then(() => {}),
      );
    }

    if (reportExists) {
      fileReadPromises.push(
        fsPromises
          .readdir(reportPath)
          .then((files) => {
            return Promise.all(
              files.map(async (file) => {
                const filePath = path.join(reportPath, file);
                const stats = await fsPromises.stat(filePath);
                if (stats.isFile()) {
                  reportFiles.push(filePath);
                }
              }),
            );
          })
          .then(() => {}),
      );
    }

    await Promise.all(fileReadPromises);

    // Create a list of options for the quick pick
    const options: { label: string; description: string; filePath: string }[] =
      [
        ...logFiles.map((filePath) => ({
          label: path.basename(filePath),
          description: "Log File",
          filePath,
        })),
        ...reportFiles.map((filePath) => ({
          label: path.basename(filePath),
          description: "Report File",
          filePath,
        })),
      ];

    // If no files were found
    if (options.length === 0) {
      showErrorMessage("No log or report files found.");
      return;
    }

    // Show a quick pick dialog
    const selection = await vscode.window.showQuickPick(options, {
      placeHolder:
        lineNumber !== undefined
          ? `Select a file to navigate to line ${lineNumber}`
          : "Select a log or report file",
    });

    if (selection) {
      openFile(selection.filePath, lineNumber);
    }
  } catch (error) {
    showErrorMessage(
      `Error fetching log files: ${error instanceof Error ? error.message : String(error)}`,
    );
    console.error("Error fetching log files:", error);
  }
}
