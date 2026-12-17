/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-2026 OpenForge Project Contributors
 */

import * as fs from "fs";
import { promises as fsPromises } from "fs";
import * as path from "path";

// Checks if the given path is a valid directory.
export function isValidPath(filePath: string): boolean {
  try {
    return fs.existsSync(filePath) && fs.lstatSync(filePath).isDirectory();
  } catch (error) {
    return false;
  }
}

/**
 * Checks if the given path exists (asynchronous version)
 * @param p Path to check
 * @returns Promise<boolean> - true if path exists, false otherwise
 */
export async function pathExistsAsync(p: string): Promise<boolean> {
  try {
    await fsPromises.access(p);
    return true;
  } catch (err) {
    return false;
  }
}

/**
 * Checks if the given path exists (synchronous fallback for compatibility)
 * @param p Path to check
 * @returns boolean - true if path exists, false otherwise
 */
export function pathExists(p: string): boolean {
  try {
    fs.accessSync(p);
  } catch (err) {
    return false;
  }
  return true;
}

/**
 * Counts the files in a directory and all of its subdirectories.
 * Symbolic links are not followed, like in the report and log trees.
 */
export async function countFilesInDirectoryAsync(
  dir: string,
): Promise<number> {
  let entries: fs.Dirent[];
  try {
    entries = await fsPromises.readdir(dir, { withFileTypes: true });
  } catch (error) {
    return 0;
  }

  const counts = await Promise.all(
    entries.map((entry) => {
      if (entry.isFile()) {
        return 1;
      }
      return entry.isDirectory()
        ? countFilesInDirectoryAsync(path.join(dir, entry.name))
        : 0;
    }),
  );

  return counts.reduce((total, count) => total + count, 0);
}
