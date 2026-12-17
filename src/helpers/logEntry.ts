/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

const LOG_LINE_HEAD = String.raw`^\[[^\]]*\][ \t]*[\w-]*\.([A-Za-z]+):[ \t]*`;

const logLineHeadPattern = new RegExp(LOG_LINE_HEAD);
const logLineHeadsInTextPattern = new RegExp(LOG_LINE_HEAD, "gm");

export interface ParsedLogLine {
  level: string;
  message: string;
}

const ERROR_LEVELS: ReadonlySet<string> = new Set([
  "ERROR",
  "CRITICAL",
  "ALERT",
  "EMERGENCY",
]);

/**
 * Tells whether a log level is ERROR or more severe.
 */
export function isErrorLevel(level: string): boolean {
  return ERROR_LEVELS.has(level.toUpperCase());
}

/**
 * Parses the first line of a log entry in the form `[timestamp] channel.LEVEL: message`.
 * Returns null for continuation lines such as stack traces.
 */
export function parseLogLine(line: string): ParsedLogLine | null {
  const match = logLineHeadPattern.exec(line);
  if (!match) {
    return null;
  }

  return { level: match[1].toUpperCase(), message: line.slice(match[0].length) };
}

/**
 * Counts the log entries in a text. Every entry is counted once, no matter how
 * often `.word:` occurs inside its message.
 */
export function countLogEntries(text: string): number {
  return text.match(logLineHeadsInTextPattern)?.length ?? 0;
}
