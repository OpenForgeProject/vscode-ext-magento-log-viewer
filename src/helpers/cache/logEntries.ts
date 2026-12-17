/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-2026 OpenForge Project Contributors
 */

import { promises as fsPromises, Stats } from "fs";
import { ScanResult, scanAppended, scanFromStart } from "./logEntryScan";

interface CountedFile {
  identity: string;
  size: number;
  mtimeMs: number;
  scan: ScanResult;
}

interface PendingCount {
  version: string;
  promise: Promise<number>;
}

const countedFiles = new Map<string, CountedFile>();
const pendingCounts = new Map<string, PendingCount>();

/**
 * Counts the log entries of a file. The result is reused as long as the file
 * keeps its modification time and size and concurrent calls share one read.
 * When a file only grew, just the appended bytes are read.
 */
export async function countLogEntriesAsync(filePath: string): Promise<number> {
  const stats = await fsPromises.stat(filePath);
  const counted = countedFiles.get(filePath);

  if (counted && isSameVersion(counted, stats)) {
    return counted.scan.total;
  }

  const pending = pendingCounts.get(filePath);
  if (pending?.version === versionOf(stats)) {
    return pending.promise;
  }

  return startCounting(filePath, stats, counted);
}

export function invalidateLogEntryCount(filePath: string): void {
  countedFiles.delete(filePath);
  pendingCounts.delete(filePath);
}

function startCounting(
  filePath: string,
  stats: Stats,
  previous: CountedFile | undefined,
): Promise<number> {
  const promise = countFile(filePath, stats, previous)
    .then((scan) => {
      rememberCount(filePath, stats, scan);
      return scan.total;
    })
    .catch((error) => {
      console.error(`Error counting log entries in ${filePath}:`, error);
      throw error;
    })
    .finally(() => {
      if (pendingCounts.get(filePath)?.promise === promise) {
        pendingCounts.delete(filePath);
      }
    });
  pendingCounts.set(filePath, { version: versionOf(stats), promise });

  return promise;
}

async function countFile(
  filePath: string,
  stats: Stats,
  previous: CountedFile | undefined,
): Promise<ScanResult> {
  if (previous && hasOnlyGrown(previous, stats)) {
    const continued = await scanAppended(filePath, previous.scan, stats.size);
    if (continued) {
      return continued;
    }
  }

  return scanFromStart(filePath, stats.size);
}

function rememberCount(filePath: string, stats: Stats, scan: ScanResult): void {
  const existing = countedFiles.get(filePath);
  if (existing && existing.mtimeMs > stats.mtimeMs) {
    return;
  }

  countedFiles.set(filePath, {
    identity: identityOf(stats),
    size: stats.size,
    mtimeMs: stats.mtimeMs,
    scan,
  });
}

function hasOnlyGrown(previous: CountedFile, stats: Stats): boolean {
  return (
    previous.identity === identityOf(stats) && stats.size > previous.size
  );
}

function isSameVersion(counted: CountedFile, stats: Stats): boolean {
  return (
    counted.identity === identityOf(stats) &&
    counted.size === stats.size &&
    counted.mtimeMs === stats.mtimeMs
  );
}

function identityOf(stats: Stats): string {
  return `${stats.dev}:${stats.ino}`;
}

function versionOf(stats: Stats): string {
  return `${identityOf(stats)}:${stats.mtimeMs}:${stats.size}`;
}
