/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-2026 OpenForge Project Contributors
 */

import * as vscode from "vscode";
import * as path from "path";
import { promises as fsPromises, Stats } from "fs";

export class LogNotificationController {
  private readonly lastErrorNotifications = new Map<string, number>();
  private readonly NOTIFICATION_THROTTLE = 60000;
  private readonly MAX_ALERT_SCAN_BYTES = 1024 * 1024;
  private readonly alertPatternThrottleMap = new Map<string, number>();
  private readonly fileAlertPositions = new Map<string, number>();
  private readonly pendingScans = new Map<string, Promise<void>>();

  constructor(private readonly workspaceRoot: string) {}

  notifyNewErrors(fileName: string, count: number): void {
    const workspaceUri = vscode.workspace.workspaceFolders?.[0]?.uri || null;
    const config = vscode.workspace.getConfiguration(
      "magentoLogViewer",
      workspaceUri,
    );
    const showNotifications = config.get<boolean>(
      "tailingShowNotifications",
      true,
    );

    if (!showNotifications) {
      return;
    }

    const now = Date.now();
    const lastNotified = this.lastErrorNotifications.get(fileName) ?? 0;

    if (now - lastNotified < this.NOTIFICATION_THROTTLE) {
      return;
    }

    this.lastErrorNotifications.set(fileName, now);

    const message = `🔴 ${count} new error(s) in ${fileName}`;
    vscode.window.showWarningMessage(message, "Open File").then((selection) => {
      if (selection === "Open File") {
        vscode.commands.executeCommand(
          "magento-log-viewer.openFile",
          path.join(this.workspaceRoot, "var", "log", fileName),
        );
      }
    });
  }

  async seedFilePositions(): Promise<void> {
    const logPath = path.join(this.workspaceRoot, "var", "log");
    const files = await fsPromises.readdir(logPath).catch(() => []);

    await Promise.all(
      files.map((file) => this.seedFilePosition(path.join(logPath, file))),
    );
  }

  async checkNewFileForAlerts(filePath: string): Promise<void> {
    await this.enqueueScan(filePath, async () => {
      this.resetPositionForNewFile(filePath);
      await this.scanFileForAlerts(filePath);
    });
  }

  async checkFileForAlerts(filePath: string): Promise<void> {
    await this.enqueueScan(filePath, () => this.scanFileForAlerts(filePath));
  }

  forgetFile(filePath: string): void {
    this.fileAlertPositions.delete(filePath);
  }

  private resetPositionForNewFile(filePath: string): void {
    if (path.extname(filePath) === ".log") {
      this.fileAlertPositions.set(filePath, 0);
    } else {
      this.fileAlertPositions.delete(filePath);
    }
  }

  private async enqueueScan(
    filePath: string,
    scan: () => Promise<void>,
  ): Promise<void> {
    const previousScan = this.pendingScans.get(filePath) ?? Promise.resolve();
    const nextScan = previousScan.catch(() => undefined).then(scan);
    this.pendingScans.set(filePath, nextScan);

    try {
      await nextScan;
    } finally {
      if (this.pendingScans.get(filePath) === nextScan) {
        this.pendingScans.delete(filePath);
      }
    }
  }

  private async scanFileForAlerts(filePath: string): Promise<void> {
    const stats = await this.statOrNull(filePath);
    if (!stats) {
      return;
    }

    const knownPosition = this.fileAlertPositions.get(filePath);
    if (this.getAlertPatterns().length === 0 || knownPosition === undefined) {
      this.fileAlertPositions.set(filePath, stats.size);
      return;
    }

    const readFrom = stats.size < knownPosition ? 0 : knownPosition;
    if (stats.size <= readFrom) {
      this.fileAlertPositions.set(filePath, stats.size);
      return;
    }

    try {
      await this.readAndCheckAlerts(filePath, readFrom, stats.size);
    } catch (error) {
      console.debug(`Skipped alert check for ${filePath}:`, error);
    }
  }

  private async seedFilePosition(filePath: string): Promise<void> {
    const stats = await this.statOrNull(filePath);
    if (stats?.isFile() && !this.fileAlertPositions.has(filePath)) {
      this.fileAlertPositions.set(filePath, stats.size);
    }
  }

  private async statOrNull(filePath: string): Promise<Stats | null> {
    try {
      return await fsPromises.stat(filePath);
    } catch {
      return null;
    }
  }

  private getAlertPatterns(): string[] {
    const workspaceUri = vscode.workspace.workspaceFolders?.[0]?.uri || null;
    return vscode.workspace
      .getConfiguration("magentoLogViewer", workspaceUri)
      .get<string[]>("tailingAlertPatterns", []);
  }

  private async readAndCheckAlerts(
    filePath: string,
    from: number,
    to: number,
  ): Promise<void> {
    const start = Math.max(from, to - this.MAX_ALERT_SCAN_BYTES);
    const bytesToRead = to - start;
    const buffer = Buffer.alloc(bytesToRead);
    const fd = await fsPromises.open(filePath, "r");
    try {
      const { bytesRead } = await fd.read(buffer, 0, bytesToRead, start);
      this.fileAlertPositions.set(filePath, start + bytesRead);
      const lines = this.toAlertLines(
        buffer.toString("utf-8", 0, bytesRead),
        start > from,
      );
      if (lines.length > 0) {
        this.checkAlertPatterns(path.basename(filePath), lines);
      }
    } finally {
      await fd.close();
    }
  }

  private toAlertLines(text: string, startsMidLine: boolean): string[] {
    const lines = text.split("\n");
    if (startsMidLine) {
      lines.shift();
    }
    return lines.filter((line) => line.trim());
  }

  public checkAlertPatterns(fileName: string, lines: string[]): void {
    const patterns = this.getAlertPatterns();

    if (patterns.length === 0) {
      return;
    }

    const now = Date.now();

    for (const patternStr of patterns) {
      const lastFired = this.alertPatternThrottleMap.get(patternStr) ?? 0;
      if (now - lastFired < this.NOTIFICATION_THROTTLE) {
        continue;
      }

      let regex: RegExp;
      try {
        regex = new RegExp(patternStr, "i");
      } catch {
        continue;
      }

      const matched = lines.some((line) => regex.test(line));
      if (matched) {
        this.alertPatternThrottleMap.set(patternStr, now);
        vscode.window
          .showWarningMessage(
            `🔔 Alert pattern matched in ${fileName}: "${patternStr}"`,
            "Open File",
          )
          .then((selection) => {
            if (selection === "Open File") {
              vscode.commands.executeCommand(
                "magento-log-viewer.openFile",
                path.join(this.workspaceRoot, "var", "log", fileName),
              );
            }
          });
      }
    }
  }
}
