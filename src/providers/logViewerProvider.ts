/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-2026 OpenForge Project Contributors
 */

import * as vscode from "vscode";
import * as fs from "fs";
import { promises as fsPromises } from "fs";
import * as path from "path";
import { BaseLogProvider } from "./baseLogProvider";
import { pathExists, pathExistsAsync } from "../helpers/pathUtils";
import { getCachedFileContent, countLogEntriesAsync } from "../helpers/caching";
import { TailingManager } from "../helpers/tailing";
import { LogItem } from "../logItem";
import { groupLogEntries } from "./logGrouping";
import { LogTailingController } from "./logTailing";
import { LogNotificationController } from "./logNotifications";

export class LogViewerProvider extends BaseLogProvider {
  public static statusBarItem: vscode.StatusBarItem | undefined;
  private tailingController = new LogTailingController(this);
  private notificationController = new LogNotificationController(
    this.workspaceRoot,
  );

  constructor(workspaceRoot: string) {
    super(workspaceRoot);

    if (!LogViewerProvider.statusBarItem) {
      LogViewerProvider.statusBarItem = vscode.window.createStatusBarItem(
        vscode.StatusBarAlignment.Left,
        100,
      );
      LogViewerProvider.statusBarItem.command =
        "magento-log-viewer.refreshLogFiles";
      LogViewerProvider.statusBarItem.show();
    }

    this.updateRefreshButtonVisibility();
    this.initializeAsync();
    this.notificationController.seedFilePositions().catch(console.error);
  }

  public setTreeView(treeView: vscode.TreeView<LogItem>): void {
    this.tailingController.setTreeView(treeView);
  }

  public setTailingManager(tailingManager: TailingManager): void {
    this.tailingController.setTailingManager(tailingManager);
  }

  private isTailing(filePath: string): boolean {
    return this.tailingController.isTailing(filePath);
  }

  protected onTreeDataChanged(): void {
    this.updateBadgeAsync().catch(console.error);
  }

  updateRefreshButtonVisibility(): void {
    vscode.commands.executeCommand(
      "setContext",
      "magentoLogViewer.hasMagentoRoot",
      !!this.workspaceRoot,
    );
    vscode.commands.executeCommand(
      "setContext",
      "magentoLogViewer.hasActiveSearch",
      !!this.searchTerm,
    );
  }

  public async searchInLogs(): Promise<void> {
    const searchOptions = await vscode.window.showInputBox({
      prompt: "Search in log entries...",
      placeHolder: "Enter search term (supports regex if enabled in settings)",
      value: this.searchTerm,
    });

    if (searchOptions !== undefined) {
      this.searchTerm = searchOptions;
      this.cachedSearchRegex = null;
      this.lastSearchTerm = "";
      this.lastSearchFlags = "";
      this.updateRefreshButtonVisibility();
      this.refresh();

      if (this.searchTerm) {
        vscode.window.showInformationMessage(
          `Searching for: "${this.searchTerm}"`,
        );
      }
    }
  }

  public async appendNewEntries(
    filePath: string,
    newLines: string[],
    startLineNumber: number,
  ): Promise<void> {
    return this.tailingController.appendNewEntries(
      filePath,
      newLines,
      startLineNumber,
    );
  }

  public async checkFileForAlerts(filePath: string): Promise<void> {
    return this.notificationController.checkFileForAlerts(filePath);
  }

  public async checkNewFileForAlerts(filePath: string): Promise<void> {
    return this.notificationController.checkNewFileForAlerts(filePath);
  }

  public forgetFileForAlerts(filePath: string): void {
    this.notificationController.forgetFile(filePath);
  }

  public notifyNewErrors(fileName: string, count: number): void {
    this.notificationController.notifyNewErrors(fileName, count);
  }

  public checkAlertPatterns(fileName: string, lines: string[]): void {
    this.notificationController.checkAlertPatterns(fileName, lines);
  }

  getTreeItem(element: LogItem): vscode.TreeItem {
    return element;
  }

  getChildren(element?: LogItem): Thenable<LogItem[]> {
    if (!this.workspaceRoot) {
      return Promise.resolve([
        new LogItem(
          "Magento root not configured. Run: Select Root Folder",
          vscode.TreeItemCollapsibleState.None,
        ),
      ]);
    }

    if (!this.isInitialized) {
      return Promise.resolve([
        new LogItem(
          "Loading log files...",
          vscode.TreeItemCollapsibleState.None,
        ),
      ]);
    }

    if (element) {
      return Promise.resolve(element.loadChildren());
    } else {
      return new Promise((resolve) => {
        this.getLogItemsAsync(this.workspaceRoot)
          .then((logItems) => {
            resolve(logItems);
          })
          .catch((error: Error) => {
            console.error("Error getting log children:", error);
            resolve([
              new LogItem(
                "Error loading log files",
                vscode.TreeItemCollapsibleState.None,
              ),
            ]);
          });
      });
    }
  }

  private async getLogItemsAsync(workspaceRoot: string): Promise<LogItem[]> {
    const logPath = path.join(workspaceRoot, "var", "log");

    if (!(await pathExistsAsync(logPath))) {
      return [
        new LogItem(`No items found`, vscode.TreeItemCollapsibleState.None),
      ];
    }

    try {
      const files = await fsPromises.readdir(logPath);
      if (files.length === 0) {
        return [
          new LogItem(`No items found`, vscode.TreeItemCollapsibleState.None),
        ];
      }

      return await this.createLogFileItems(logPath, files);
    } catch (error) {
      console.error(`Error reading directory ${logPath}:`, error);
      return [
        new LogItem(
          "Error loading log files",
          vscode.TreeItemCollapsibleState.None,
        ),
      ];
    }
  }

  private async createLogFileItems(
    logPath: string,
    files: string[],
  ): Promise<LogItem[]> {
    const items: LogItem[] = [];
    const batchSize = 5;

    for (let i = 0; i < files.length; i += batchSize) {
      const batch = files.slice(i, i + batchSize);
      const batchItems = await Promise.all(
        batch.map((file) => this.createLogFileItem(path.join(logPath, file))),
      );
      items.push(...batchItems.filter((item): item is LogItem => item !== null));

      if (i + batchSize < files.length) {
        await new Promise((resolve) => setTimeout(resolve, 1));
      }
    }

    return items;
  }

  private async createLogFileItem(filePath: string): Promise<LogItem | null> {
    try {
      const stats = await fsPromises.stat(filePath);
      if (!stats.isFile()) {
        return null;
      }

      const entryCount = await this.countEntriesWithFallback(filePath);
      return this.buildLogFileItem(filePath, entryCount);
    } catch (error) {
      console.error(`Error processing file ${filePath}:`, error);
      return null;
    }
  }

  private buildLogFileItem(filePath: string, entryCount: number): LogItem {
    const isTailingActive = this.isTailing(filePath);
    const fileName = path.basename(filePath);

    const logFile = new LogItem(
      isTailingActive ? `${fileName} 📡 Live` : fileName,
      entryCount > 0
        ? vscode.TreeItemCollapsibleState.Collapsed
        : vscode.TreeItemCollapsibleState.None,
      {
        command: "magento-log-viewer.openFile",
        title: "Open Log File",
        arguments: [filePath],
      },
    ).withEntryCount(entryCount);
    logFile.iconPath = isTailingActive
      ? new vscode.ThemeIcon("broadcast", new vscode.ThemeColor("charts.green"))
      : new vscode.ThemeIcon("file");
    logFile.contextValue = isTailingActive ? "logItem-tailing" : "logItem";
    logFile.childrenLoader = () => this.getLogFileLines(filePath);
    return logFile;
  }

  private async countEntriesWithFallback(filePath: string): Promise<number> {
    try {
      return await countLogEntriesAsync(filePath);
    } catch (error) {
      console.error(`Error counting entries in ${filePath}:`, error);
      return this.getLogFileLines(filePath).reduce(
        (total, level) => total + level.entryCount,
        0,
      );
    }
  }

  public getLogFileLines(filePath: string): LogItem[] {
    const fileContent = getCachedFileContent(filePath);
    if (!fileContent) {
      return [];
    }

    const lines = fileContent.split("\n");
    return this.groupLogEntries(lines, filePath);
  }

  public groupLogEntries(lines: string[], filePath: string): LogItem[] {
    return groupLogEntries(
      this.groupByMessage,
      this.matchesSearchTerm.bind(this),
      lines,
      filePath,
    );
  }

  async getLogFilesWithoutUpdatingBadge(dir: string): Promise<LogItem[]> {
    if (!pathExists(dir)) {
      return [];
    }

    const files = fs.readdirSync(dir);
    const items = await Promise.all(
      files.map(async (file) => {
        const filePath = path.join(dir, file);
        if (!fs.lstatSync(filePath).isFile()) {
          return null;
        }

        let logEntryCount = 0;
        try {
          logEntryCount = await countLogEntriesAsync(filePath);
        } catch (error) {
          console.error(`Error counting entries in ${filePath}:`, error);
        }

        return new LogItem(file, vscode.TreeItemCollapsibleState.None, {
          command: "magento-log-viewer.openFile",
          title: "Open Log File",
          arguments: [filePath],
        }).withEntryCount(logEntryCount);
      }),
    );

    return items.filter(Boolean) as LogItem[];
  }

  private async updateBadgeAsync(): Promise<void> {
    const logPath = path.join(this.workspaceRoot, "var", "log");
    const logFiles = await this.getLogFilesWithoutUpdatingBadge(logPath);
    const totalEntries = logFiles.reduce(
      (count, file) => count + (file.entryCount || 0),
      0,
    );

    const searchInfo = this.searchTerm ? ` | Search: "${this.searchTerm}"` : "";
    if (LogViewerProvider.statusBarItem) {
      LogViewerProvider.statusBarItem.text = `Magento Log-Entries: ${totalEntries}${searchInfo}`;
    }
  }

  dispose() {
    super.dispose();
    if (LogViewerProvider.statusBarItem) {
      LogViewerProvider.statusBarItem.dispose();
      LogViewerProvider.statusBarItem = undefined;
    }
  }
}
