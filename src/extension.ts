/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-2026 OpenForge Project Contributors
 */

import * as vscode from 'vscode';
import { promptMagentoProjectSelection, showErrorMessage, activateExtension, isValidPath, clearFileContentCache, selectMagentoRootFolderDirect, getEffectiveMagentoRoot, selectMagentoRootFromSettings, stopPeriodicCleanup } from './helpers';
import { ReportViewerProvider } from './logViewer';
import { showUpdateNotification } from './updateNotifier';
import { explainError } from './aiAnalysis';
import { registerAgentTools } from './agent/registerAgentTools';

export function activate(context: vscode.ExtensionContext): void {

  // Show Update-Popup first (lightweight operation)
  showUpdateNotification(context);

  // Register the settings button command
  context.subscriptions.push(vscode.commands.registerCommand('magento-log-viewer.selectMagentoRootFromSettings', () => {
    selectMagentoRootFromSettings();
  }));

  // Register AI Analysis command
  context.subscriptions.push(vscode.commands.registerCommand('magento-log-viewer.explainError', (item?: unknown) => {
    explainError(item);
  }));

  registerAgentTools(context);

  // Initialize extension in a more intelligent way
  const initializeExtension = async () => {
    try {
      // Wait for workspace to be stable before heavy file operations
      // This helps when VS Code is still indexing files
      if (vscode.workspace.workspaceFolders && vscode.workspace.workspaceFolders.length > 0) {
        // Small delay to let indexing settle, but not too long to affect UX
        await new Promise(resolve => setTimeout(resolve, 500));
      }

      const workspaceFolders = vscode.workspace.workspaceFolders;
      const workspaceUri = workspaceFolders?.[0]?.uri || null;

      const config = vscode.workspace.getConfiguration('magentoLogViewer', workspaceUri);
      const isMagentoProject = config.get<string>('isMagentoProject', 'Please select');

      if (isMagentoProject === 'Please select') {
        promptMagentoProjectSelection(config, context);
      } else if (isMagentoProject === 'Yes') {
        const magentoRoot = getEffectiveMagentoRoot(workspaceUri);
        if (!magentoRoot || !isValidPath(magentoRoot)) {
          // Show error message and automatically open folder picker
          vscode.window.showErrorMessage(
            'Magento root path is not set or is not a directory.',
            'Select Magento Root Folder'
          ).then(selection => {
            if (selection === 'Select Magento Root Folder') {
              selectMagentoRootFolderDirect(config, context);
            }
          });
          return;
        }

        activateExtension(context, magentoRoot, new ReportViewerProvider(magentoRoot));
      }
    } catch (error) {
      console.error('Failed to initialize Magento Log Viewer:', error);
      showErrorMessage('Failed to initialize Magento Log Viewer. Check the console for details.');
    }
  };

  // Initialize asynchronously to avoid blocking VS Code startup
  initializeExtension();
}

export function deactivate(): void {
  // Stop periodic cleanup
  stopPeriodicCleanup();

  // Clear any context values we set
  vscode.commands.executeCommand('setContext', 'magentoLogViewer.hasMagentoRoot', undefined);
  vscode.commands.executeCommand('setContext', 'magentoLogViewer.hasTailedFiles', undefined);
  vscode.commands.executeCommand('setContext', 'magentoLogViewer.tailingActive', undefined);

  // Clear all caches to free memory
  clearFileContentCache();
}
