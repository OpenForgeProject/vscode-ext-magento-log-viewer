/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-2026 OpenForge Project Contributors
 */

import * as vscode from "vscode";

export class LogItem extends vscode.TreeItem {
  /**
   * Raw entry count associated with this item (e.g. number of log entries).
   * Set it with `withEntryCount`; it is shown as description and used for badge calculations.
   */
  public entryCount = 0;

  constructor(
    public readonly label: string,
    public readonly collapsibleState: vscode.TreeItemCollapsibleState,
    public readonly command?: vscode.Command,
    public children?: LogItem[],
    public iconPath?: vscode.ThemeIcon,
    public contextValue: string = "logItem",
    public rawText?: string,
  ) {
    super(label, collapsibleState as vscode.TreeItemCollapsibleState);
    this.contextValue = contextValue;

    // Add colors based on log level
    if (this.label.includes("ERROR")) {
      this.tooltip = "Error Message";
      this.resourceUri = vscode.Uri.parse("error");
    } else if (this.label.includes("WARN")) {
      this.tooltip = "Warning Message";
      this.resourceUri = vscode.Uri.parse("warning");
    } else if (this.label.includes("DEBUG")) {
      this.tooltip = "Debug Message";
      this.resourceUri = vscode.Uri.parse("debug");
    } else if (this.label.includes("INFO")) {
      this.tooltip = "Info Message";
      this.resourceUri = vscode.Uri.parse("info");
    }
  }

  description = "";

  public withEntryCount(entryCount: number): this {
    this.entryCount = entryCount;
    this.description = entryCount > 0 ? `(${entryCount})` : "";
    return this;
  }

  /**
   * Children that are expensive to build can be provided as a loader.
   * They are created once, when the item is expanded for the first time.
   */
  public childrenLoader?: () => LogItem[];

  public loadChildren(): LogItem[] {
    if (!this.children && this.childrenLoader) {
      this.children = this.childrenLoader();
    }
    return this.children ?? [];
  }
}

/**
 * Returns the file path stored as first command argument of a file item,
 * or undefined when the item does not represent a file.
 */
export function getLogItemFilePath(
  item?: Pick<LogItem, "command">,
): string | undefined {
  const firstArgument = item?.command?.arguments?.[0];
  return typeof firstArgument === "string" && firstArgument
    ? firstArgument
    : undefined;
}
