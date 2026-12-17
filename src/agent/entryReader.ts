/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as vscode from "vscode";
import { promises as fsPromises } from "fs";
import { LogEntryHead, parseLogEntryHead } from "../helpers/logEntry";

export const DEFAULT_CHUNK_BYTES = 256 * 1024;
export const NEWLINE = 0x0a;
export const CARRIAGE_RETURN = 0x0d;
export const MAX_LINE_BYTES = 1024 * 1024;
export const MAX_CONTINUATION_LINES = 200;
export const MAX_CONTINUATION_LINE_CHARS = 2000;
const EMPTY_CONTEXT = /(?:\s{1,3}(?:\[\]|\{\})){1,2}$/;

/**
 * Removes the empty context and extra data that Monolog appends to a message
 * ("[] []"), so they neither cost tokens nor stand in the way of a pattern that ends
 * with the message. Context with content is kept.
 */
export function stripEmptyContext(message: string): string {
  return message.replace(EMPTY_CONTEXT, "");
}

/**
 * A log entry: its first line `[timestamp] channel.LEVEL: message` and the
 * lines that follow it up to the next first line, such as a stack trace.
 */
export interface LogEntry {
  /** Byte offset of the first line of the entry. */
  offset: number;
  timestamp: string;
  timestampMs: number | undefined;
  channel: string;
  level: string;
  /** The first line without the timestamp, channel, level and empty context. */
  message: string;
  /** True when the first line was longer than the reader keeps. */
  messageTruncated: boolean;
  /** The lines after the first line, at most the first 200 of them. */
  continuation: string[];
  droppedContinuationLines: number;
}

export interface ReadOptions {
  chunkBytes?: number;
  token?: vscode.CancellationToken;
  /** Read only the part of the file before this byte offset. */
  endOffset?: number;
  /** Asked before every chunk; reading ends quietly when it returns true. */
  shouldStop?: () => boolean;
}

interface ReverseLine {
  text: string;
  offset: number;
  truncated: boolean;
}

interface SplitResult {
  lines: ReverseLine[];
  partial: Buffer;
}

/**
 * Reads the entries of a log file from the end to the beginning, so the newest entry
 * comes first. Only the chunks that are needed are read: stop iterating to stop reading.
 * Lines before the first entry of the file are ignored.
 */
export async function* readEntriesNewestFirst(
  filePath: string,
  options: ReadOptions = {},
): AsyncGenerator<LogEntry> {
  const assembler = new EntryAssembler();

  for await (const line of readLinesNewestFirst(filePath, options)) {
    const entry = assembler.push(line);
    if (entry) {
      yield entry;
    }
  }
}

/**
 * Looks up the 1-based line number for byte offsets of a file. Offsets beyond
 * the end of the file are not part of the result.
 */
export async function findLineNumbers(
  filePath: string,
  offsets: readonly number[],
  token?: vscode.CancellationToken,
): Promise<Map<number, number>> {
  const targets = [...new Set(offsets)].sort((a, b) => a - b);
  const lineNumbers = new Map<number, number>();
  if (targets.length === 0) {
    return lineNumbers;
  }

  const handle = await fsPromises.open(filePath, "r");
  try {
    await numberLines(handle, targets, lineNumbers, token);
  } finally {
    await handle.close();
  }

  return lineNumbers;
}

async function numberLines(
  handle: fsPromises.FileHandle,
  targets: number[],
  lineNumbers: Map<number, number>,
  token: vscode.CancellationToken | undefined,
): Promise<void> {
  const buffer = Buffer.alloc(DEFAULT_CHUNK_BYTES);
  let state: LineCountState = { line: 1, targetIndex: 0 };

  for (let position = 0; state.targetIndex < targets.length; ) {
    throwIfCancelled(token);
    const { bytesRead } = await handle.read(buffer, 0, buffer.length, position);
    if (bytesRead === 0) {
      return;
    }
    const chunk = buffer.subarray(0, bytesRead);
    state = numberLinesInChunk(chunk, position, state, targets, lineNumbers);
    position += bytesRead;
  }
}

async function* readLinesNewestFirst(
  filePath: string,
  options: ReadOptions,
): AsyncGenerator<ReverseLine> {
  const handle = await fsPromises.open(filePath, "r");
  try {
    const { size } = await handle.stat();
    const reader = new ReverseLineReader(
      handle,
      Math.min(options.endOffset ?? size, size),
      options.chunkBytes ?? DEFAULT_CHUNK_BYTES,
    );

    while (reader.hasMore()) {
      throwIfCancelled(options.token);
      if (options.shouldStop?.()) {
        return;
      }
      yield* await reader.readPreviousChunk();
    }
    yield* reader.finish();
  } finally {
    await handle.close();
  }
}

/**
 * Walks through a file backwards in chunks and returns the complete lines of every
 * chunk. The beginning of a line that continues in the previous chunk is kept
 * as carry; for lines longer than MAX_LINE_BYTES only their beginning is kept.
 */
class ReverseLineReader {
  private position: number;
  private carry: Buffer = Buffer.alloc(0);
  private carryTruncated = false;

  constructor(
    private readonly handle: fsPromises.FileHandle,
    private readonly end: number,
    private readonly chunkBytes: number,
  ) {
    this.position = end;
  }

  public hasMore(): boolean {
    return this.position > 0;
  }

  public async readPreviousChunk(): Promise<ReverseLine[]> {
    const length = Math.min(this.chunkBytes, this.position);
    this.position -= length;
    const chunk = await readChunk(this.handle, this.position, length);
    const data = this.carry.length > 0 ? Buffer.concat([chunk, this.carry]) : chunk;
    const split = splitLines(data, this.position, this.position + length === this.end);

    const lines = this.markTruncatedCarry(split.lines);
    const continuesCarry = split.lines.length === 0;
    this.carryTruncated =
      (continuesCarry && this.carryTruncated) || split.partial.length > MAX_LINE_BYTES;
    this.carry = split.partial.subarray(0, MAX_LINE_BYTES);
    return lines;
  }

  public finish(): ReverseLine[] {
    if (this.carry.length === 0) {
      return [];
    }
    return [toLine(this.carry, 0, this.carry.length, 0, this.carryTruncated)];
  }

  private markTruncatedCarry(lines: ReverseLine[]): ReverseLine[] {
    if (lines.length === 0 || !this.carryTruncated) {
      return lines;
    }
    return [{ ...lines[0], truncated: true }, ...lines.slice(1)];
  }
}

async function readChunk(
  handle: fsPromises.FileHandle,
  position: number,
  length: number,
): Promise<Buffer> {
  const chunk = Buffer.alloc(length);
  const { bytesRead } = await handle.read(chunk, 0, length, position);
  return bytesRead === length ? chunk : chunk.subarray(0, bytesRead);
}

/**
 * Splits a buffer into lines, newest line first. The bytes before the first line
 * break belong to a line that starts in an earlier chunk and are returned as partial.
 */
function splitLines(
  data: Buffer,
  baseOffset: number,
  endsAtFileEnd: boolean,
): SplitResult {
  const lines: ReverseLine[] = [];
  let lineEnd =
    endsAtFileEnd && data[data.length - 1] === NEWLINE
      ? data.length - 1
      : data.length;

  while (lineEnd > 0) {
    const newline = data.lastIndexOf(NEWLINE, lineEnd - 1);
    if (newline === -1) {
      break;
    }
    lines.push(toLine(data, newline + 1, lineEnd, baseOffset, false));
    lineEnd = newline;
  }

  return { lines, partial: data.subarray(0, lineEnd) };
}

function toLine(
  data: Buffer,
  start: number,
  end: number,
  baseOffset: number,
  truncated: boolean,
): ReverseLine {
  const lineEnd = data[end - 1] === CARRIAGE_RETURN ? end - 1 : end;
  const keptEnd = Math.min(lineEnd, start + MAX_LINE_BYTES);

  return {
    text: data.toString("utf8", start, keptEnd),
    offset: baseOffset + start,
    truncated: truncated || keptEnd < lineEnd,
  };
}

class EntryAssembler {
  private continuation: string[] = [];
  private droppedLines = 0;

  public push(line: ReverseLine): LogEntry | undefined {
    const head = parseLogEntryHead(line.text);
    if (!head) {
      this.collect(line.text);
      return undefined;
    }

    const entry = buildLogEntry(head, line, this.continuation.reverse(), this.droppedLines);
    this.continuation = [];
    this.droppedLines = 0;
    return entry;
  }

  private collect(text: string): void {
    this.continuation.push(text.slice(0, MAX_CONTINUATION_LINE_CHARS));
    if (this.continuation.length > MAX_CONTINUATION_LINES) {
      this.continuation.shift();
      this.droppedLines++;
    }
  }
}

/**
 * Builds a log entry from its parsed first line. The reverse and the forward reader
 * produce entries through this function, so both return the same shape.
 */
export function buildLogEntry(
  head: LogEntryHead,
  line: { offset: number; truncated: boolean },
  continuation: string[],
  droppedContinuationLines: number,
): LogEntry {
  const parsed = Date.parse(head.timestamp);

  return {
    offset: line.offset,
    timestamp: head.timestamp,
    timestampMs: Number.isNaN(parsed) ? undefined : parsed,
    channel: head.channel,
    level: head.level,
    message: stripEmptyContext(head.message),
    messageTruncated: line.truncated,
    continuation,
    droppedContinuationLines,
  };
}

interface LineCountState {
  line: number;
  targetIndex: number;
}

function numberLinesInChunk(
  chunk: Buffer,
  chunkOffset: number,
  state: LineCountState,
  targets: number[],
  lineNumbers: Map<number, number>,
): LineCountState {
  let { line, targetIndex } = state;
  let cursor = 0;

  while (targetIndex < targets.length && targets[targetIndex] < chunkOffset + chunk.length) {
    const targetInChunk = targets[targetIndex] - chunkOffset;
    line += countNewlines(chunk, cursor, targetInChunk);
    cursor = targetInChunk;
    lineNumbers.set(targets[targetIndex], line);
    targetIndex++;
  }

  return { line: line + countNewlines(chunk, cursor, chunk.length), targetIndex };
}

function countNewlines(buffer: Buffer, from: number, to: number): number {
  let count = 0;
  for (let index = buffer.indexOf(NEWLINE, from); index !== -1 && index < to; ) {
    count++;
    index = buffer.indexOf(NEWLINE, index + 1);
  }
  return count;
}

export function throwIfCancelled(
  token: vscode.CancellationToken | undefined,
): void {
  if (token?.isCancellationRequested) {
    throw new vscode.CancellationError();
  }
}
