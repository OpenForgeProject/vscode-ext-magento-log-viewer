/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as vscode from "vscode";
import { promises as fsPromises } from "fs";
import { parseLogEntryHead } from "../../helpers/logEntry";
import { AgentTool, quoteForDisplay, ToolRun } from "../agentTool";
import { AgentToolError } from "../errors";
import { findLineNumbers, LogEntry, readEntriesNewestFirst } from "../entryReader";
import { EntryView, toEntryView } from "../entryView";
import { prepareEntryHead, prepareExcerpt } from "../excerpt";
import { readEntriesForward } from "../forwardReader";
import { locateLine } from "../lineLocator";
import { MAX_NUMBERED_FILE_BYTES } from "../lineNumbers";
import { SelectedLogFile } from "../logScan";
import { selectLogFiles } from "../selectLogFiles";
import {
  asToolInput,
  optionalInteger,
  requiredInteger,
  requiredString,
} from "../toolInput";
import { TOOL_NAMES } from "../toolNames";
import { takeWithinBudget, UNTRUSTED_CONTENT_NOTICE } from "../toolResult";

const MAX_FILE_NAME_CHARS = 255;
const TRACE_LINE_CHARS = 500;
const TRACE_BUDGET_CHARS = 14000;
const CONTEXT_MESSAGE_CHARS = 200;
const LINE = { min: 1, max: 100_000_000 };
const ENTRIES_BEFORE = { min: 0, max: 10, fallback: 2 };
const ENTRIES_AFTER = { min: 0, max: 10, fallback: 1 };
const TRACE_LINES = { min: 0, max: 300, fallback: 80 };
const MESSAGE_CHARS = { min: 50, max: 6000, fallback: 4000 };

interface GetEntryInput {
  file: string;
  line: number;
  entriesBefore: number;
  entriesAfter: number;
  traceLines: number;
  maxMessageChars: number;
}

interface Neighbourhood {
  entry: LogEntry;
  before: LogEntry[];
  after: LogEntry[];
}

interface FullEntryView {
  line: number | undefined;
  time: string;
  level: string;
  channel: string;
  message: string;
  messageTruncated?: boolean;
  traceLineCount?: number;
  trace?: string[];
  traceLinesNotShown?: number;
}

interface Prepared<T> {
  view: T;
  redactions: number;
}

/**
 * Returns one log entry as a whole, with its stack trace and the entries right before
 * and after it, found by a file name and a line number from a search result.
 */
export class GetLogEntryTool extends AgentTool<GetEntryInput> {
  protected readonly sharesLogContent = true;

  protected parseInput(raw: unknown): GetEntryInput {
    const input = asToolInput(raw);

    return {
      file: requiredString(input, "file", MAX_FILE_NAME_CHARS),
      line: requiredInteger(input, "line", LINE),
      entriesBefore: optionalInteger(input, "entriesBefore", ENTRIES_BEFORE),
      entriesAfter: optionalInteger(input, "entriesAfter", ENTRIES_AFTER),
      traceLines: optionalInteger(input, "traceLines", TRACE_LINES),
      maxMessageChars: optionalInteger(input, "maxMessageChars", MESSAGE_CHARS),
    };
  }

  protected describe(input: GetEntryInput): string {
    return `Reading the log entry at line ${input.line} of ${quoteForDisplay(input.file)} with its stack trace`;
  }

  protected async run(input: GetEntryInput, run: ToolRun): Promise<object> {
    const [file] = await selectLogFiles(run.workspace, input.file, 1);
    await assertAddressable(file);
    const found = await readNeighbourhood(file, input, run.token);
    const offsets = [found.entry, ...found.before, ...found.after].map(
      (entry) => entry.offset,
    );
    const lines = await findLineNumbers(file.path, offsets, run.token);

    return describeResult(file, input, found, lines, run.settings.redactSensitiveData);
  }
}

async function assertAddressable(file: SelectedLogFile): Promise<void> {
  const { size } = await fsPromises.stat(file.path);
  if (size > MAX_NUMBERED_FILE_BYTES) {
    throw new AgentToolError(
      `${file.name} is too large to address by line number. Narrow the search with text or since instead.`,
    );
  }
}

async function readNeighbourhood(
  file: SelectedLogFile,
  input: GetEntryInput,
  token: vscode.CancellationToken,
): Promise<Neighbourhood> {
  const headOffset = await findEntryStart(file, input.line, token);
  const before = await takeEntries(
    readEntriesNewestFirst(file.path, { endOffset: headOffset, token }),
    input.entriesBefore,
  );
  const [entry, ...after] = await takeEntries(
    readEntriesForward(file.path, {
      startOffset: headOffset,
      token,
      maxContinuationLines: TRACE_LINES.max,
    }),
    1 + input.entriesAfter,
  );
  if (!entry) {
    throw new AgentToolError(`No log entry found at line ${input.line} of ${file.name}.`);
  }

  return { entry, before: before.reverse(), after };
}

async function findEntryStart(
  file: SelectedLogFile,
  line: number,
  token: vscode.CancellationToken,
): Promise<number> {
  const location = await locateLine(file.path, line, token);
  if (!location.found) {
    throw new AgentToolError(
      `${file.name} has ${location.lineCount} lines, so line ${line} does not exist. Use a line number from a search result.`,
    );
  }

  return parseLogEntryHead(location.text)
    ? location.offset
    : startOfPreviousEntry(file, line, location.offset, token);
}

async function startOfPreviousEntry(
  file: SelectedLogFile,
  line: number,
  lineOffset: number,
  token: vscode.CancellationToken,
): Promise<number> {
  const [previous] = await takeEntries(
    readEntriesNewestFirst(file.path, { endOffset: lineOffset, token }),
    1,
  );
  if (!previous) {
    throw new AgentToolError(
      `Line ${line} of ${file.name} is not part of a log entry. Entries start with [timestamp] channel.LEVEL: message.`,
    );
  }

  return previous.offset;
}

async function takeEntries(
  entries: AsyncGenerator<LogEntry>,
  count: number,
): Promise<LogEntry[]> {
  const taken: LogEntry[] = [];
  if (count === 0) {
    return taken;
  }

  for await (const entry of entries) {
    taken.push(entry);
    if (taken.length >= count) {
      break;
    }
  }

  return taken;
}

function describeResult(
  file: SelectedLogFile,
  input: GetEntryInput,
  found: Neighbourhood,
  lines: Map<number, number>,
  redact: boolean,
): object {
  const main = describeEntry(found.entry, lines.get(found.entry.offset), input, redact);
  const before = found.before.map((entry) => describeNeighbour(file, entry, lines, redact));
  const after = found.after.map((entry) => describeNeighbour(file, entry, lines, redact));
  const maskedValues = totalRedactions([main, ...before, ...after]);

  return {
    file: file.name,
    requestedLine: input.line,
    entry: main.view,
    entriesBefore: before.map((item) => item.view),
    entriesAfter: after.map((item) => item.view),
    maskedValues: redact ? maskedValues : undefined,
    notice: UNTRUSTED_CONTENT_NOTICE,
    hint: `entriesBefore and entriesAfter are the neighbouring entries in the file, shortened. Use ${TOOL_NAMES.searchLogEntries} to find similar entries.`,
  };
}

function totalRedactions(items: Array<Prepared<unknown>>): number {
  return items.reduce((sum, item) => sum + item.redactions, 0);
}

function describeNeighbour(
  file: SelectedLogFile,
  entry: LogEntry,
  lines: Map<number, number>,
  redact: boolean,
): Prepared<EntryView> {
  return toEntryView({ file, entry }, lines.get(entry.offset), {
    maxMessageChars: CONTEXT_MESSAGE_CHARS,
    traceLines: 0,
    redact,
  });
}

function describeEntry(
  entry: LogEntry,
  line: number | undefined,
  input: GetEntryInput,
  redact: boolean,
): Prepared<FullEntryView> {
  const message = prepareExcerpt(entry.message, redact, input.maxMessageChars);
  const trace = prepareTrace(entry, input.traceLines, redact);
  const head = prepareEntryHead(entry, redact);
  const totalLines = entry.continuation.length + entry.droppedContinuationLines;
  return {
    redactions: message.redactions + trace.redactions + head.redactions,
    view: {
      line,
      time: head.time,
      level: head.level,
      channel: head.channel,
      message: message.text,
      messageTruncated: message.truncated || entry.messageTruncated || undefined,
      traceLineCount: totalLines > 0 ? totalLines : undefined,
      trace: trace.lines.length > 0 ? trace.lines : undefined,
      traceLinesNotShown: totalLines - trace.lines.length || undefined,
    },
  };
}

function prepareTrace(
  entry: LogEntry,
  traceLines: number,
  redact: boolean,
): { lines: string[]; redactions: number } {
  const prepared = entry.continuation
    .slice(0, traceLines)
    .map((text) => prepareExcerpt(text, redact, TRACE_LINE_CHARS));
  const { kept } = takeWithinBudget(
    prepared.map((excerpt) => excerpt.text),
    TRACE_BUDGET_CHARS,
  );

  return {
    lines: kept,
    redactions: prepared
      .slice(0, kept.length)
      .reduce((sum, excerpt) => sum + excerpt.redactions, 0),
  };
}
