/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-2026 OpenForge Project Contributors
 */

import * as fs from "fs";
import { promises as fsPromises } from "fs";
import { countLogEntries } from "../logEntry";

interface CountedFileVersion {
  version: string;
  count: number;
}

interface PendingCount {
  version: string;
  promise: Promise<number>;
}

const countedFiles = new Map<string, CountedFileVersion>();
const pendingCounts = new Map<string, PendingCount>();

/**
 * Counts the log entries of a file. The result is reused as long as the file
 * keeps its modification time and size, and concurrent calls share one read.
 */
export async function countLogEntriesAsync(filePath: string): Promise<number> {
  const stats = await fsPromises.stat(filePath);
  const version = `${stats.mtimeMs}:${stats.size}`;

  const counted = countedFiles.get(filePath);
  if (counted?.version === version) {
    return counted.count;
  }

  const pending = pendingCounts.get(filePath);
  if (pending?.version === version) {
    return pending.promise;
  }

  return startCounting(filePath, version);
}

export function invalidateLogEntryCount(filePath: string): void {
  countedFiles.delete(filePath);
  pendingCounts.delete(filePath);
}

function startCounting(filePath: string, version: string): Promise<number> {
  const promise = streamCountLogEntries(filePath)
    .then((count) => {
      countedFiles.set(filePath, { version, count });
      return count;
    })
    .finally(() => {
      if (pendingCounts.get(filePath)?.promise === promise) {
        pendingCounts.delete(filePath);
      }
    });
  pendingCounts.set(filePath, { version, promise });

  return promise;
}

class LogEntryCounter {
  private partialLine = "";
  private count = 0;

  public push(chunk: string): void {
    const text = this.partialLine + chunk;
    const lastNewline = text.lastIndexOf("\n");

    if (lastNewline === -1) {
      this.partialLine = text;
      return;
    }

    this.count += countLogEntries(text.slice(0, lastNewline));
    this.partialLine = text.slice(lastNewline + 1);
  }

  public total(): number {
    return this.count + countLogEntries(this.partialLine);
  }
}

function streamCountLogEntries(filePath: string): Promise<number> {
  return new Promise((resolve, reject) => {
    try {
      const stream = fs.createReadStream(filePath, { encoding: "utf8" });
      const counter = new LogEntryCounter();

      stream.on("data", (chunk: string | Buffer) => {
        counter.push(typeof chunk === "string" ? chunk : chunk.toString());
      });

      stream.on("end", () => {
        resolve(counter.total());
      });

      stream.on("error", (error) => {
        console.error(`Error counting log entries in ${filePath}:`, error);
        reject(error);
      });
    } catch (error) {
      reject(error);
    }
  });
}
