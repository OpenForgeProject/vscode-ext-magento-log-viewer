/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import { LogEntry } from "./entryReader";
import { rankOfLevel } from "./filters";

const MAX_KEY_SOURCE_CHARS = 300;
const MAX_GROUPS = 2000;

const UUID =
  /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi;
const LONG_HEX = /\b[0-9a-f]{12,64}\b/gi;
const NUMBERS = /\d+/g;
const WHITESPACE = /\s+/g;

export interface MessageGroup {
  key: string;
  count: number;
  level: string;
  levelRank: number;
  channel: string;
  example: string;
  files: Set<string>;
  firstSeen: string;
  firstSeenMs: number | undefined;
  lastSeen: string;
  lastSeenMs: number | undefined;
}

/**
 * Reduces a message to what stays the same between repeated occurrences: ids, numbers
 * and hashes are replaced.
 */
export function normalizeMessage(message: string): string {
  return message
    .slice(0, MAX_KEY_SOURCE_CHARS)
    .replace(UUID, "<uuid>")
    .replace(LONG_HEX, "<hex>")
    .replace(NUMBERS, "#")
    .replace(WHITESPACE, " ")
    .trim();
}

/**
 * Counts log entries by their normalized message. The number of distinct groups is
 * limited, so a log full of unique messages cannot use unbounded memory.
 */
export class MessageGroups {
  private readonly groups = new Map<string, MessageGroup>();
  private readonly levels = new Map<string, number>();
  private overflowEntries = 0;

  get distinctGroups(): number {
    return this.groups.size;
  }

  get entriesOutsideGroups(): number {
    return this.overflowEntries;
  }

  levelCounts(): Record<string, number> {
    return Object.fromEntries(this.levels);
  }

  add(entry: LogEntry, fileName: string): void {
    const level = entry.level.toUpperCase();
    this.levels.set(level, (this.levels.get(level) ?? 0) + 1);

    const key = normalizeMessage(entry.message);
    const existing = this.groups.get(key);
    if (existing) {
      mergeIntoGroup(existing, entry, level, fileName);
    } else if (this.groups.size < MAX_GROUPS) {
      this.groups.set(key, createGroup(key, entry, level, fileName));
    } else {
      this.overflowEntries++;
    }
  }

  /**
   * The most frequent groups first; groups with the same count are ordered by recency.
   */
  top(limit: number): MessageGroup[] {
    return [...this.groups.values()]
      .sort(
        (a, b) =>
          b.count - a.count || (b.lastSeenMs ?? 0) - (a.lastSeenMs ?? 0),
      )
      .slice(0, limit);
  }
}

function createGroup(
  key: string,
  entry: LogEntry,
  level: string,
  fileName: string,
): MessageGroup {
  return {
    key,
    count: 1,
    level,
    levelRank: rankOfLevel(level) ?? -1,
    channel: entry.channel,
    example: entry.message,
    files: new Set([fileName]),
    firstSeen: entry.timestamp,
    firstSeenMs: entry.timestampMs,
    lastSeen: entry.timestamp,
    lastSeenMs: entry.timestampMs,
  };
}

function mergeIntoGroup(
  group: MessageGroup,
  entry: LogEntry,
  level: string,
  fileName: string,
): void {
  group.count++;
  group.files.add(fileName);

  const rank = rankOfLevel(level) ?? -1;
  if (rank > group.levelRank) {
    group.level = level;
    group.levelRank = rank;
  }

  extendSeenRange(group, entry);
}

function extendSeenRange(group: MessageGroup, entry: LogEntry): void {
  if (isEarlier(entry.timestampMs, group.firstSeenMs)) {
    group.firstSeen = entry.timestamp;
    group.firstSeenMs = entry.timestampMs;
  }
  if (isLater(entry.timestampMs, group.lastSeenMs)) {
    group.lastSeen = entry.timestamp;
    group.lastSeenMs = entry.timestampMs;
    group.example = entry.message;
    group.channel = entry.channel;
  }
}

function isEarlier(candidate: number | undefined, current: number | undefined): boolean {
  return candidate !== undefined && (current === undefined || candidate < current);
}

function isLater(candidate: number | undefined, current: number | undefined): boolean {
  return candidate !== undefined && (current === undefined || candidate > current);
}
