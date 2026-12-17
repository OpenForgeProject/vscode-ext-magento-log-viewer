/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as fs from "fs";
import { promises as fsPromises } from "fs";
import { countLogEntries } from "../logEntry";

const ANCHOR_BYTES = 64;
const NEWLINE = 0x0a;

/**
 * The part of a file that ends with a line break and can therefore never
 * change by appending to the file.
 */
export interface SettledLines {
  /** Number of bytes up to and including the last line break. */
  offset: number;
  /** Number of log entries inside those bytes. */
  count: number;
  /** The last bytes before the offset, used to notice a rewritten file. */
  anchor: Buffer;
}

export interface ScanResult extends SettledLines {
  /** Entries of the whole file, including a last line without line break. */
  total: number;
}

const NOTHING_SETTLED: SettledLines = {
  offset: 0,
  count: 0,
  anchor: Buffer.alloc(0),
};

/**
 * Counts the log entries of the first `size` bytes of a file.
 */
export function scanFromStart(
  filePath: string,
  size: number,
): Promise<ScanResult> {
  return readLines(filePath, NOTHING_SETTLED, size);
}

/**
 * Continues counting after the settled lines of an earlier scan. Returns null
 * when the bytes before the settled offset changed, which means the file was
 * rewritten and has to be counted from the start.
 */
export async function scanAppended(
  filePath: string,
  settled: SettledLines,
  size: number,
): Promise<ScanResult | null> {
  if (!(await anchorMatches(filePath, settled))) {
    return null;
  }

  return readLines(filePath, settled, size);
}

async function readLines(
  filePath: string,
  settled: SettledLines,
  size: number,
): Promise<ScanResult> {
  const scanner = new LineScanner(settled);

  if (size > settled.offset) {
    const stream = fs.createReadStream(filePath, {
      start: settled.offset,
      end: size - 1,
    });
    for await (const chunk of stream) {
      scanner.push(chunk as Buffer);
    }
  }

  return scanner.result();
}

async function anchorMatches(
  filePath: string,
  settled: SettledLines,
): Promise<boolean> {
  if (settled.anchor.length === 0) {
    return true;
  }

  const handle = await fsPromises.open(filePath, "r");
  try {
    const buffer = Buffer.alloc(settled.anchor.length);
    const { bytesRead } = await handle.read(
      buffer,
      0,
      buffer.length,
      settled.offset - settled.anchor.length,
    );
    return bytesRead === buffer.length && buffer.equals(settled.anchor);
  } finally {
    await handle.close();
  }
}

class LineScanner {
  private pendingChunks: Buffer[] = [];
  private offset: number;
  private count: number;
  private anchor: Buffer;

  constructor(settled: SettledLines) {
    this.offset = settled.offset;
    this.count = settled.count;
    this.anchor = settled.anchor;
  }

  public push(chunk: Buffer): void {
    const lastNewline = chunk.lastIndexOf(NEWLINE);

    if (lastNewline === -1) {
      this.pendingChunks.push(chunk);
      return;
    }

    const completeLines = Buffer.concat([
      ...this.pendingChunks,
      chunk.subarray(0, lastNewline + 1),
    ]);
    this.count += countLogEntries(completeLines.toString("utf8"));
    this.offset += completeLines.length;
    this.anchor = lastBytes(this.anchor, completeLines);
    this.pendingChunks = [chunk.subarray(lastNewline + 1)];
  }

  public result(): ScanResult {
    const pendingLine = Buffer.concat(this.pendingChunks).toString("utf8");

    return {
      offset: this.offset,
      count: this.count,
      anchor: this.anchor,
      total: this.count + countLogEntries(pendingLine),
    };
  }
}

function lastBytes(previousAnchor: Buffer, appended: Buffer): Buffer {
  const combined =
    appended.length >= ANCHOR_BYTES
      ? appended
      : Buffer.concat([previousAnchor, appended]);
  return Buffer.from(combined.subarray(-ANCHOR_BYTES));
}
