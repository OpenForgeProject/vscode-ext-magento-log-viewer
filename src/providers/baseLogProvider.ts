/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-2026 OpenForge Project Contributors
 */

import * as vscode from "vscode";
import { LogItem } from "../logItem";
import { LeadingTrailingThrottle } from "../helpers/throttle";

const VIEW_SETTINGS = [
  "groupByMessage",
  "searchCaseSensitive",
  "searchUseRegex",
];

export abstract class BaseLogProvider
  implements vscode.TreeDataProvider<LogItem>, vscode.Disposable
{
  public static readonly TREE_REFRESH_INTERVAL_MS = 300;

  protected _onDidChangeTreeData: vscode.EventEmitter<
    LogItem | undefined | void
  > = new vscode.EventEmitter<LogItem | undefined | void>();
  readonly onDidChangeTreeData: vscode.Event<LogItem | undefined | void> =
    this._onDidChangeTreeData.event;
  private readonly treeRefreshThrottle = new LeadingTrailingThrottle(
    () => this.fireTreeDataChanged(),
    BaseLogProvider.TREE_REFRESH_INTERVAL_MS,
  );
  protected groupByMessage: boolean = true;
  protected disposables: vscode.Disposable[] = [];
  protected isInitialized: boolean = false;
  public searchTerm: string = "";
  public searchCaseSensitive: boolean = false;
  public searchUseRegex: boolean = false;
  protected cachedSearchRegex: RegExp | null = null;
  protected lastSearchTerm: string = "";
  protected lastSearchFlags: string = "";

  constructor(protected workspaceRoot: string) {
    this.loadViewSettings();
    this.disposables.push(
      vscode.workspace.onDidChangeConfiguration((event) =>
        this.onConfigurationChanged(event),
      ),
    );
  }

  private loadViewSettings(): void {
    const workspaceUri = vscode.workspace.workspaceFolders?.[0]?.uri || null;
    const config = vscode.workspace.getConfiguration(
      "magentoLogViewer",
      workspaceUri,
    );
    this.groupByMessage = config.get<boolean>("groupByMessage", true);
    this.searchCaseSensitive = config.get<boolean>(
      "searchCaseSensitive",
      false,
    );
    this.searchUseRegex = config.get<boolean>("searchUseRegex", false);
  }

  private onConfigurationChanged(event: vscode.ConfigurationChangeEvent): void {
    const viewSettingChanged = VIEW_SETTINGS.some((setting) =>
      event.affectsConfiguration(`magentoLogViewer.${setting}`),
    );
    if (!viewSettingChanged) {
      return;
    }

    this.loadViewSettings();
    this.refresh();
  }

  protected async initializeAsync(): Promise<void> {
    try {
      // Wait a bit for VS Code indexing to settle
      await new Promise((resolve) => setTimeout(resolve, 300));
      this.isInitialized = true;
      this.fireTreeDataChanged();
    } catch (error) {
      console.error(
        `Error during ${this.constructor.name} initialization:`,
        error,
      );
      this.isInitialized = true; // Set to true anyway to prevent blocking
      this.fireTreeDataChanged();
    }
  }

  protected onTreeDataChanged(): void {
    // Override in subclass if needed
  }

  private fireTreeDataChanged(): void {
    this._onDidChangeTreeData.fire();
    this.onTreeDataChanged();
  }

  abstract updateRefreshButtonVisibility(): void;

  public refresh(specificFilePath?: string): void {
    if (!this.workspaceRoot) {
      vscode.window.showErrorMessage(
        "No workspace root found. Please open a Magento project.",
      );
      return;
    }
    this.treeRefreshThrottle.trigger();
  }

  public matchesSearchTerm(text: string): boolean {
    if (!this.searchTerm) {
      return true; // No search term, show all
    }

    try {
      if (this.searchUseRegex) {
        const flags = this.searchCaseSensitive ? "" : "i";

        // Cache regex compilation
        if (
          !this.cachedSearchRegex ||
          this.lastSearchTerm !== this.searchTerm ||
          this.lastSearchFlags !== flags
        ) {
          this.cachedSearchRegex = new RegExp(this.searchTerm, flags);
          this.lastSearchTerm = this.searchTerm;
          this.lastSearchFlags = flags;
        }

        return this.cachedSearchRegex.test(text);
      } else {
        const searchText = this.searchCaseSensitive ? text : text.toLowerCase();
        const searchTerm = this.searchCaseSensitive
          ? this.searchTerm
          : this.searchTerm.toLowerCase();
        return searchText.includes(searchTerm);
      }
    } catch (error) {
      // Invalid regex, fall back to simple string search
      this.cachedSearchRegex = null;
      const searchText = this.searchCaseSensitive ? text : text.toLowerCase();
      const searchTerm = this.searchCaseSensitive
        ? this.searchTerm
        : this.searchTerm.toLowerCase();
      return searchText.includes(searchTerm);
    }
  }

  public clearSearch(): void {
    this.searchTerm = "";
    this.cachedSearchRegex = null;
    this.lastSearchTerm = "";
    this.lastSearchFlags = "";
    this.updateRefreshButtonVisibility();
    this.refresh();
    vscode.window.showInformationMessage("Search cleared");
  }

  abstract getTreeItem(element: LogItem): vscode.TreeItem;
  abstract getChildren(element?: LogItem): Thenable<LogItem[]>;

  dispose() {
    this.treeRefreshThrottle.dispose();
    this._onDidChangeTreeData.dispose();
    this.cachedSearchRegex = null;
    this.lastSearchTerm = "";
    this.lastSearchFlags = "";
    while (this.disposables.length) {
      const disposable = this.disposables.pop();
      if (disposable) {
        disposable.dispose();
      }
    }
  }
}
