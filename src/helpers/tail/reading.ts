/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-2026 OpenForge Project Contributors
 */

import { promises as fsPromises } from "fs";

export interface TailReadResult {
  content: string;
  newPosition: number;
  truncated: boolean;
}

/**
 * Reads the bytes appended to a file since `fromPosition`.
 * When the file became smaller than `fromPosition` (truncation or rotation),
 * reading restarts at the beginning of the file and `truncated` is set.
 * Returns null when the file cannot be read.
 */
export async function readFileFromPosition(
  filePath: string,
  fromPosition: number,
): Promise<TailReadResult | null> {
  try {
    const stats = await fsPromises.stat(filePath);
    const truncated = stats.size < fromPosition;
    const startPosition = truncated ? 0 : fromPosition;

    if (stats.size === startPosition) {
      return { content: "", newPosition: startPosition, truncated };
    }

    const bytesToRead = stats.size - startPosition;
    const buffer = Buffer.alloc(bytesToRead);
    const fd = await fsPromises.open(filePath, "r");

    try {
      const { bytesRead } = await fd.read(
        buffer,
        0,
        bytesToRead,
        startPosition,
      );

      return {
        content: buffer.toString("utf-8", 0, bytesRead),
        newPosition: startPosition + bytesRead,
        truncated,
      };
    } finally {
      await fd.close();
    }
  } catch (error) {
    console.error(`Error reading file from position ${fromPosition}:`, error);
    return null;
  }
}

export function processNewContent(
  fileInfo: { buffer: string },
  newContent: string,
): string[] {
  if (!newContent) {
    return [];
  }

  const fullContent = fileInfo.buffer + newContent;
  const lines = fullContent.split("\n");

  fileInfo.buffer = lines.pop() || "";

  return lines;
}
