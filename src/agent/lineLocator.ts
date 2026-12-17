/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as vscode from "vscode";
import { promises as fsPromises } from "fs";
import { DEFAULT_CHUNK_BYTES, NEWLINE, throwIfCancelled } from "./entryReader";

const PREVIEW_BYTES = 8192;

export type LineLocation =
  | { found: true; offset: number; text: string }
  | { found: false; lineCount: number };

interface Scan {
  offset: number | undefined;
  lineCount: number;
}

/**
 * Finds where a 1-based line starts in a file and returns the beginning of its text.
 * When the file has fewer lines, the number of lines is returned instead.
 */
export async function locateLine(
  filePath: string,
  line: number,
  token?: vscode.CancellationToken,
): Promise<LineLocation> {
  const handle = await fsPromises.open(filePath, "r");
  try {
    const { size } = await handle.stat();
    const scan =
      line === 1
        ? { offset: size > 0 ? 0 : undefined, lineCount: Math.min(size, 1) }
        : await scanForLine(handle, size, line, token);
    if (scan.offset === undefined) {
      return { found: false, lineCount: scan.lineCount };
    }

    return {
      found: true,
      offset: scan.offset,
      text: await previewLine(handle, scan.offset),
    };
  } finally {
    await handle.close();
  }
}

async function scanForLine(
  handle: fsPromises.FileHandle,
  size: number,
  line: number,
  token: vscode.CancellationToken | undefined,
): Promise<Scan> {
  const buffer = Buffer.alloc(DEFAULT_CHUNK_BYTES);
  let newlines = 0;
  let lastByte = NEWLINE;
  for (let position = 0; position < size; ) {
    const chunk = await readNextChunk(handle, buffer, position, token);
    if (!chunk) {
      break;
    }
    const result = findNewline(chunk, newlines, line - 1);
    if (result.index !== undefined) {
      return startAfter(position + result.index + 1, size, line);
    }
    newlines = result.newlines;
    lastByte = chunk[chunk.length - 1];
    position += chunk.length;
  }

  return { offset: undefined, lineCount: newlines + (lastByte === NEWLINE ? 0 : 1) };
}

async function readNextChunk(
  handle: fsPromises.FileHandle,
  buffer: Buffer,
  position: number,
  token: vscode.CancellationToken | undefined,
): Promise<Buffer | undefined> {
  throwIfCancelled(token);
  const { bytesRead } = await handle.read(buffer, 0, buffer.length, position);

  return bytesRead === 0 ? undefined : buffer.subarray(0, bytesRead);
}

/**
 * Looks for the line break that ends line `target` - 1 inside a chunk, given how many
 * line breaks came before it, and counts the line breaks of the chunk otherwise.
 */
function findNewline(
  chunk: Buffer,
  before: number,
  target: number,
): { index: number | undefined; newlines: number } {
  let newlines = before;
  for (let at = chunk.indexOf(NEWLINE); at !== -1; at = chunk.indexOf(NEWLINE, at + 1)) {
    if (++newlines === target) {
      return { index: at, newlines };
    }
  }

  return { index: undefined, newlines };
}

function startAfter(offset: number, size: number, line: number): Scan {
  return offset < size
    ? { offset, lineCount: line }
    : { offset: undefined, lineCount: line - 1 };
}

async function previewLine(
  handle: fsPromises.FileHandle,
  offset: number,
): Promise<string> {
  const buffer = Buffer.alloc(PREVIEW_BYTES);
  const { bytesRead } = await handle.read(buffer, 0, buffer.length, offset);
  const newline = buffer.subarray(0, bytesRead).indexOf(NEWLINE);

  return buffer
    .toString("utf8", 0, newline === -1 ? bytesRead : newline)
    .replace(/\r$/, "");
}
