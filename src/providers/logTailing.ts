/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-2026 OpenForge Project Contributors
 */

import * as vscode from "vscode";
import * as path from "path";
import { LogItem } from "../logItem";
import { TailingManager } from "../helpers/tailing";
import { parseLogLine, isErrorLevel } from "../helpers/logEntry";

export interface LogTailingDelegate {
  matchesSearchTerm(text: string): boolean;
  checkAlertPatterns(fileName: string, lines: string[]): void;
  notifyNewErrors(fileName: string, count: number): void;
  refresh(specificFilePath?: string): void;
}

interface TailedEntry {
  level: string;
  line: string;
  message: string;
  lineNumber: number;
}

export class LogTailingController {
  private treeView: vscode.TreeView<LogItem> | null = null;
  private tailingManager: TailingManager | null = null;

  constructor(private readonly delegate: LogTailingDelegate) {}

  setTreeView(treeView: vscode.TreeView<LogItem>): void {
    this.treeView = treeView;
  }

  setTailingManager(tailingManager: TailingManager): void {
    this.tailingManager = tailingManager;
  }

  isTailing(filePath: string): boolean {
    return this.tailingManager?.isTailing(filePath) ?? false;
  }

  async appendNewEntries(
    filePath: string,
    newLines: string[],
    startLineNumber: number,
  ): Promise<void> {
    const fileName = path.basename(filePath);
    this.delegate.checkAlertPatterns(fileName, newLines);

    const newEntries = this.parseIncrementalLines(newLines, startLineNumber);

    if (newEntries.some((entry) => this.matchesSearchTerm(entry))) {
      await this.showNewEntries(filePath);
    }

    const errorCount = newEntries.filter((entry) =>
      isErrorLevel(entry.level),
    ).length;
    if (errorCount > 0) {
      this.delegate.notifyNewErrors(fileName, errorCount);
    }
  }

  private matchesSearchTerm(entry: TailedEntry): boolean {
    return (
      this.delegate.matchesSearchTerm(entry.line) ||
      this.delegate.matchesSearchTerm(entry.message)
    );
  }

  private async showNewEntries(filePath: string): Promise<void> {
    this.delegate.refresh(filePath);

    const workspaceUri = vscode.workspace.workspaceFolders?.[0]?.uri || null;
    const config = vscode.workspace.getConfiguration(
      "magentoLogViewer",
      workspaceUri,
    );
    if (!config.get<boolean>("tailingAutoScroll", true)) {
      return;
    }

    await this.scrollEditorToEnd(filePath);

    if (this.treeView) {
      try {
        this.treeView.message = undefined;
      } catch (error) {
        console.debug("Auto-scroll tree failed:", error);
      }
    }
  }

  private async scrollEditorToEnd(filePath: string): Promise<void> {
    try {
      const targetEditor = vscode.window.visibleTextEditors.find(
        (editor) => editor.document.uri.fsPath === filePath,
      );

      if (targetEditor) {
        const lastLine = targetEditor.document.lineCount - 1;
        const lastCharacter =
          targetEditor.document.lineAt(lastLine).text.length;
        const endPosition = new vscode.Position(lastLine, lastCharacter);
        const endRange = new vscode.Range(endPosition, endPosition);
        targetEditor.revealRange(endRange, vscode.TextEditorRevealType.Default);
      }
    } catch (error) {
      console.debug("Error scrolling editor to end:", error);
    }
  }

  private parseIncrementalLines(
    lines: string[],
    startLineNumber: number,
  ): TailedEntry[] {
    const parsedEntries: TailedEntry[] = [];

    lines.forEach((line, index) => {
      const parsedLine = parseLogLine(line);
      if (parsedLine) {
        parsedEntries.push({
          ...parsedLine,
          line,
          lineNumber: startLineNumber + index,
        });
      }
    });

    return parsedEntries;
  }
}
