/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as vscode from "vscode";
import { promises as fsPromises } from "fs";
import { LogEntryHead, parseLogEntryHead } from "../helpers/logEntry";
import {
  buildLogEntry,
  CARRIAGE_RETURN,
  DEFAULT_CHUNK_BYTES,
  LogEntry,
  MAX_CONTINUATION_LINE_CHARS,
  MAX_CONTINUATION_LINES,
  MAX_LINE_BYTES,
  NEWLINE,
  throwIfCancelled,
} from "./entryReader";

const DEFAULT_MAX_BYTES = 8 * 1024 * 1024;

export interface ForwardReadOptions {
  startOffset: number;
  token?: vscode.CancellationToken;
  chunkBytes?: number;
  /** Stop reading after this many bytes, so one endless entry cannot read a whole file. */
  maxBytes?: number;
  /** How many lines after the first line are kept per entry. Defaults to 200. */
  maxContinuationLines?: number;
}

interface ForwardLine {
  text: string;
  offset: number;
  truncated: boolean;
}

/**
 * Reads the entries of a log file from a byte offset towards the end, oldest first.
 * Stop iterating to stop reading. The offset has to be the start of a line.
 */
export async function* readEntriesForward(
  filePath: string,
  options: ForwardReadOptions,
): AsyncGenerator<LogEntry> {
  const assembler = new ForwardAssembler(
    options.maxContinuationLines ?? MAX_CONTINUATION_LINES,
  );

  for await (const line of readLinesForward(filePath, options)) {
    const entry = assembler.push(line);
    if (entry) {
      yield entry;
    }
  }

  const last = assembler.finish();
  if (last) {
    yield last;
  }
}

async function* readLinesForward(
  filePath: string,
  options: ForwardReadOptions,
): AsyncGenerator<ForwardLine> {
  const handle = await fsPromises.open(filePath, "r");
  try {
    const builder = new LineBuilder(options.startOffset);
    const limit = options.startOffset + (options.maxBytes ?? DEFAULT_MAX_BYTES);
    const buffer = Buffer.alloc(options.chunkBytes ?? DEFAULT_CHUNK_BYTES);

    for (let position = options.startOffset; position < limit; ) {
      throwIfCancelled(options.token);
      const { bytesRead } = await handle.read(buffer, 0, buffer.length, position);
      if (bytesRead === 0) {
        break;
      }
      yield* builder.feed(buffer.subarray(0, bytesRead), position);
      position += bytesRead;
    }

    yield* builder.finish();
  } finally {
    await handle.close();
  }
}

/**
 * Cuts a stream of chunks into lines. Of a line longer than MAX_LINE_BYTES only the
 * beginning is kept.
 */
class LineBuilder {
  private parts: Buffer[] = [];
  private keptBytes = 0;
  private totalBytes = 0;
  private lineOffset: number;

  constructor(startOffset: number) {
    this.lineOffset = startOffset;
  }

  public *feed(chunk: Buffer, chunkOffset: number): Generator<ForwardLine> {
    let from = 0;
    for (let newline = chunk.indexOf(NEWLINE, from); newline !== -1; ) {
      this.append(chunk.subarray(from, newline));
      yield this.complete(chunkOffset + newline + 1);
      from = newline + 1;
      newline = chunk.indexOf(NEWLINE, from);
    }
    this.append(chunk.subarray(from));
  }

  public *finish(): Generator<ForwardLine> {
    if (this.totalBytes > 0) {
      yield this.complete(this.lineOffset + this.totalBytes);
    }
  }

  private append(segment: Buffer): void {
    this.totalBytes += segment.length;
    const room = MAX_LINE_BYTES - this.keptBytes;
    if (room > 0 && segment.length > 0) {
      const kept = segment.subarray(0, room);
      this.parts.push(Buffer.from(kept));
      this.keptBytes += kept.length;
    }
  }

  private complete(nextLineOffset: number): ForwardLine {
    const data = Buffer.concat(this.parts, this.keptBytes);
    const end = data[data.length - 1] === CARRIAGE_RETURN ? data.length - 1 : data.length;
    const line = {
      text: data.toString("utf8", 0, end),
      offset: this.lineOffset,
      truncated: this.totalBytes > this.keptBytes,
    };

    this.parts = [];
    this.keptBytes = 0;
    this.totalBytes = 0;
    this.lineOffset = nextLineOffset;
    return line;
  }
}

class ForwardAssembler {
  private head: LogEntryHead | undefined;
  private headLine: ForwardLine | undefined;
  private continuation: string[] = [];
  private droppedLines = 0;

  constructor(private readonly maxContinuationLines: number) {}

  public push(line: ForwardLine): LogEntry | undefined {
    const head = parseLogEntryHead(line.text);
    if (!head) {
      this.collect(line.text);
      return undefined;
    }

    const finished = this.finish();
    this.head = head;
    this.headLine = line;
    return finished;
  }

  public finish(): LogEntry | undefined {
    if (!this.head || !this.headLine) {
      return undefined;
    }

    const entry = buildLogEntry(
      this.head,
      this.headLine,
      this.continuation,
      this.droppedLines,
    );
    this.head = undefined;
    this.headLine = undefined;
    this.continuation = [];
    this.droppedLines = 0;
    return entry;
  }

  private collect(text: string): void {
    if (!this.head) {
      return;
    }
    if (this.continuation.length < this.maxContinuationLines) {
      this.continuation.push(text.slice(0, MAX_CONTINUATION_LINE_CHARS));
    } else {
      this.droppedLines++;
    }
  }
}
