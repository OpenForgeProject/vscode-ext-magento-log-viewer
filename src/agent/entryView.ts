/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import { Candidate } from "./collectMatches";
import { prepareEntryHead, prepareExcerpt } from "./excerpt";

const TRACE_LINE_CHARS = 300;

export interface EntryView {
  file: string;
  line?: number;
  time: string;
  level: string;
  channel: string;
  message: string;
  traceLineCount?: number;
  trace?: string[];
}

export interface EntryViewOptions {
  maxMessageChars: number;
  traceLines: number;
  redact: boolean;
}

/**
 * Turns a found entry into what an agent receives: masked and shortened text, and the
 * first lines of the stack trace when they were asked for.
 */
export function toEntryView(
  candidate: Candidate,
  line: number | undefined,
  options: EntryViewOptions,
): { view: EntryView; redactions: number } {
  const { entry } = candidate;
  const message = prepareExcerpt(entry.message, options.redact, options.maxMessageChars);
  const trace = shownTrace(candidate, options);
  const head = prepareEntryHead(entry, options.redact);
  const traceLineCount = entry.continuation.length + entry.droppedContinuationLines;

  return {
    redactions: message.redactions + trace.redactions + head.redactions,
    view: {
      file: candidate.file.name,
      line,
      time: head.time,
      level: head.level,
      channel: head.channel,
      message: message.text,
      traceLineCount: traceLineCount > 0 ? traceLineCount : undefined,
      trace: trace.lines.length > 0 ? trace.lines : undefined,
    },
  };
}

function shownTrace(
  candidate: Candidate,
  options: EntryViewOptions,
): { lines: string[]; redactions: number } {
  const prepared = candidate.entry.continuation
    .slice(0, options.traceLines)
    .map((text) => prepareExcerpt(text, options.redact, TRACE_LINE_CHARS));

  return {
    lines: prepared.map((excerpt) => excerpt.text),
    redactions: prepared.reduce((sum, excerpt) => sum + excerpt.redactions, 0),
  };
}
