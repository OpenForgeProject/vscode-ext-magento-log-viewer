/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import { AgentToolError } from "./errors";

const ARCHIVE_EXTENSION = /\.(?:gz|tgz|zip|bz2|xz|7z|tar|zst)$/i;

/**
 * Compressed archives that rotation tools leave next to the logs cannot be read as text.
 */
export function isArchiveName(fileName: string): boolean {
  return ARCHIVE_EXTENSION.test(fileName);
}

export function assertTextLogName(fileName: string): void {
  if (isArchiveName(fileName)) {
    throw new AgentToolError(
      `"${fileName}" is a compressed archive and cannot be read as text. Ask the user to unpack it first.`,
    );
  }
}

export function formatByteSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  if (bytes < 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}
