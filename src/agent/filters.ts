/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import { parseTimeDuration } from "../helpers/cleanup";
import { AgentToolError } from "./errors";
import { LogEntry } from "./entryReader";
import { prepareLogText } from "./redaction";
import { testRegexAgainstAll } from "./regexRunner";
import { hasAmbiguousRepetition } from "./regexSafety";

const MAX_REGEX_LENGTH = 200;
const MAX_REPEAT_COUNT = 1000;
const MAX_SEARCHABLE_CHARS = 20000;
const MAX_MASKED_SEARCH_CHARS = 4000;
const MAX_REGEX_INPUT_CHARS = 4000;

const LEVEL_RANKS: Readonly<Record<string, number>> = {
  DEBUG: 0,
  INFO: 1,
  NOTICE: 2,
  WARNING: 3,
  WARN: 3,
  ERROR: 4,
  CRITICAL: 5,
  ALERT: 6,
  EMERGENCY: 7,
};

export const LEVEL_NAMES = [
  "DEBUG",
  "INFO",
  "NOTICE",
  "WARNING",
  "ERROR",
  "CRITICAL",
  "ALERT",
  "EMERGENCY",
] as const;

const REPEAT_COUNTS = /\{(\d+)(?:,(\d*))?\}/g;
const DURATION_HINT =
  "Use an ISO 8601 date-time such as 2025-05-27T19:00:00+02:00 or a duration counted back from now such as 30min, 2h, 7d, 2w or 3M.";

export interface EntryFilterOptions {
  level?: string;
  minLevel?: string;
  text?: string;
  regex?: string;
  caseSensitive?: boolean;
  since?: string;
  until?: string;
}

export interface EntryFilter {
  matches(entry: LogEntry): boolean;
  /**
   * Like matches for several entries at once. A regular expression is tested for all
   * of them in one go, which is what makes it possible to interrupt it.
   */
  matchesAll(entries: readonly LogEntry[]): boolean[];
  /** True for an entry that is older than the start of the time range. */
  isBeforeRange(entry: LogEntry): boolean;
}

/**
 * Returns the severity rank of a level name, or undefined for an unknown level.
 */
export function rankOfLevel(level: string): number | undefined {
  return LEVEL_RANKS[level.toUpperCase()];
}

/**
 * Validates a level name from tool input and returns it in upper case.
 */
export function parseLevelName(input: string, label: string): string {
  const level = String(input).trim().toUpperCase();
  if (rankOfLevel(level) === undefined) {
    throw new AgentToolError(
      `Unknown ${label} "${String(input).slice(0, 40)}". Use one of: ${LEVEL_NAMES.join(", ")}.`,
    );
  }

  return level;
}

/**
 * Converts a time boundary from tool input to epoch milliseconds. A duration such as
 * "2h" means that long before now, anything else has to be a date or date-time.
 */
export function parseTimeBoundary(
  input: string,
  nowMs: number,
  label: string,
): number {
  const text = String(input).trim();
  const durationMs = parseTimeDuration(text);
  if (durationMs !== null && durationMs > 0) {
    return nowMs - durationMs;
  }

  const parsed = /^\d{4}-\d{2}-\d{2}/.test(text) ? Date.parse(text) : Number.NaN;
  if (Number.isNaN(parsed)) {
    throw new AgentToolError(
      `Invalid ${label} "${text.slice(0, 60)}". ${DURATION_HINT}`,
    );
  }

  return parsed;
}

/**
 * Compiles a regular expression from tool input. The pattern is limited in length and
 * rejected when it nests quantifiers or asks for huge repetitions, because such
 * patterns can take exponential time on log text.
 */
export function compileSearchRegex(
  pattern: string,
  caseSensitive: boolean,
): RegExp {
  assertSafeRegexShape(String(pattern));

  try {
    return new RegExp(String(pattern), caseSensitive ? "" : "i");
  } catch (error) {
    const reason = error instanceof Error ? error.message : "syntax error";
    throw new AgentToolError(
      `Invalid regular expression: ${reason.slice(0, 120)}. Fix the pattern or search with the text parameter instead.`,
    );
  }
}

/**
 * Builds the matcher for a log search from tool input. With `redact` the text and
 * regex filters are applied to the masked text.
 */
export function createEntryFilter(
  options: EntryFilterOptions,
  nowMs: number = Date.now(),
  redact: boolean = false,
): EntryFilter {
  const range = parseRange(options, nowMs);
  const matchesLevels = createLevelMatcher(options);
  const matchTexts = createTextMatcher(options, redact);
  const matchesAll = (entries: readonly LogEntry[]): boolean[] =>
    matchAll(
      entries,
      (entry) => matchesLevels(entry) && isInRange(entry, range),
      matchTexts,
    );

  return {
    isBeforeRange: (entry) =>
      range.sinceMs !== undefined &&
      entry.timestampMs !== undefined &&
      entry.timestampMs < range.sinceMs,
    matchesAll,
    matches: (entry) => matchesAll([entry])[0],
  };
}

function matchAll(
  entries: readonly LogEntry[],
  passesBasics: (entry: LogEntry) => boolean,
  matchTexts: (entries: readonly LogEntry[]) => boolean[],
): boolean[] {
  const passing = entries.filter(passesBasics);
  const textResults = matchTexts(passing);
  const results = new Map(
    passing.map((entry, index) => [entry, textResults[index]]),
  );

  return entries.map((entry) => results.get(entry) === true);
}

function assertSafeRegexShape(pattern: string): void {
  if (pattern.length === 0 || pattern.length > MAX_REGEX_LENGTH) {
    throw new AgentToolError(
      `The regex must be between 1 and ${MAX_REGEX_LENGTH} characters long.`,
    );
  }

  const hasHugeRepeat = [...pattern.matchAll(REPEAT_COUNTS)].some((match) =>
    [match[1], match[2]].some((count) => Number(count) > MAX_REPEAT_COUNT),
  );
  if (hasAmbiguousRepetition(pattern) || hasHugeRepeat) {
    throw new AgentToolError(
      "The regex is too complex: repeating a group that contains a repetition or an alternation, such as (a+)+ or (a|b)*, and repetitions above 1000 can take exponential time. Use a simpler pattern or the text parameter.",
    );
  }
}

interface TimeRange {
  sinceMs: number | undefined;
  untilMs: number | undefined;
}

function parseRange(options: EntryFilterOptions, nowMs: number): TimeRange {
  return {
    sinceMs: options.since
      ? parseTimeBoundary(options.since, nowMs, "since")
      : undefined,
    untilMs: options.until
      ? parseTimeBoundary(options.until, nowMs, "until")
      : undefined,
  };
}

function isInRange(entry: LogEntry, range: TimeRange): boolean {
  if (range.sinceMs === undefined && range.untilMs === undefined) {
    return true;
  }

  const time = entry.timestampMs;
  return (
    time !== undefined &&
    (range.sinceMs === undefined || time >= range.sinceMs) &&
    (range.untilMs === undefined || time <= range.untilMs)
  );
}

function createLevelMatcher(options: EntryFilterOptions): (entry: LogEntry) => boolean {
  const level = options.level ? parseLevelName(options.level, "level") : undefined;
  const minRank = options.minLevel
    ? rankOfLevel(parseLevelName(options.minLevel, "minLevel"))
    : undefined;

  return (entry) => matchesLevel(entry, level, minRank);
}

function matchesLevel(
  entry: LogEntry,
  level: string | undefined,
  minRank: number | undefined,
): boolean {
  const rank = rankOfLevel(entry.level);
  if (level !== undefined && rank !== rankOfLevel(level)) {
    return false;
  }

  return minRank === undefined || (rank !== undefined && rank >= minRank);
}

function createTextMatcher(
  options: EntryFilterOptions,
  redact: boolean,
): (entries: readonly LogEntry[]) => boolean[] {
  const caseSensitive = options.caseSensitive === true;
  const needle = foldedNeedle(options.text, caseSensitive);
  const regex = options.regex
    ? compileSearchRegex(options.regex, caseSensitive)
    : undefined;
  if (needle === undefined && regex === undefined) {
    return (entries) => entries.map(() => true);
  }

  return (entries) => {
    const texts = entries.map((entry) => searchableText(entry, redact));
    const hasNeedle = texts.map(
      (text) =>
        needle === undefined ||
        (caseSensitive ? text : text.toLowerCase()).includes(needle),
    );

    return regex ? matchRegex(regex, texts, hasNeedle) : hasNeedle;
  };
}

function foldedNeedle(
  text: string | undefined,
  caseSensitive: boolean,
): string | undefined {
  if (!text) {
    return undefined;
  }

  return caseSensitive ? text : text.toLowerCase();
}

function matchRegex(
  regex: RegExp,
  texts: readonly string[],
  candidates: readonly boolean[],
): boolean[] {
  const indexes = texts.flatMap((_, index) => (candidates[index] ? [index] : []));
  const results = testRegexAgainstAll(
    regex,
    indexes.map((index) => texts[index].slice(0, MAX_REGEX_INPUT_CHARS)),
  );
  const matched = new Set(indexes.filter((_, position) => results[position]));

  return texts.map((_, index) => matched.has(index));
}

/**
 * The text a text or regex filter is applied to. When values are masked for the agent,
 * the filter sees the masked text, so a search cannot be used to probe for a secret
 * that the agent is not allowed to read.
 */
function searchableText(entry: LogEntry, redact: boolean): string {
  const raw = joinWithin(
    [entry.message, ...entry.continuation],
    redact ? MAX_MASKED_SEARCH_CHARS : MAX_SEARCHABLE_CHARS,
  );

  return redact ? prepareLogText(raw, true).text : raw;
}

function joinWithin(parts: readonly string[], maxChars: number): string {
  let text = "";
  for (const part of parts) {
    text += text === "" ? part : `\n${part}`;
    if (text.length >= maxChars) {
      break;
    }
  }

  return text.slice(0, maxChars);
}
