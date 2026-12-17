/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as vscode from "vscode";
import { LogEntry, readEntriesNewestFirst } from "./entryReader";
import { EntryFilter } from "./filters";
import { ScanBudget } from "./scanBudget";

const BATCH_SIZE = 64;

export interface SelectedLogFile {
  name: string;
  path: string;
}

/**
 * How a scan of one file ended: it looked at everything that can match, the visitor
 * asked to stop, or the budget ran out before the whole range was read.
 */
export type ScanEnd = "complete" | "stopped" | "limit";

/**
 * Reads a log file from the newest entry backwards and passes the entries that match
 * the filter to `visit`. Reading stops at the start of the time range, when `visit`
 * returns false or when the budget is used up, also in a file that has hardly any
 * entries. Entries are checked in batches, so that a regular expression can be
 * stopped when it takes too long.
 */
export async function scanNewestFirst(
  file: SelectedLogFile,
  filter: EntryFilter,
  budget: ScanBudget,
  token: vscode.CancellationToken,
  visit: (entry: LogEntry) => boolean,
): Promise<ScanEnd> {
  budget.startFile();
  const batch: LogEntry[] = [];
  const entries = readEntriesNewestFirst(file.path, {
    token,
    shouldStop: () => budget.checkTime(),
  });
  for await (const entry of entries) {
    const end = endOfScan(entry, filter, budget);
    if (end) {
      return finishBatch(batch, end, filter, visit);
    }
    batch.push(entry);
    if (batch.length >= BATCH_SIZE && !visitMatches(batch, filter, visit)) {
      return "stopped";
    }
  }

  return finishBatch(batch, budget.timedOut ? "limit" : "complete", filter, visit);
}

/**
 * Tells whether the scan ends at this entry: the budget is used up, or the entry is
 * older than the time range.
 */
function endOfScan(
  entry: LogEntry,
  filter: EntryFilter,
  budget: ScanBudget,
): ScanEnd | undefined {
  if (!budget.take()) {
    return "limit";
  }

  return filter.isBeforeRange(entry) ? "complete" : undefined;
}

function finishBatch(
  batch: LogEntry[],
  end: ScanEnd,
  filter: EntryFilter,
  visit: (entry: LogEntry) => boolean,
): ScanEnd {
  return visitMatches(batch, filter, visit) ? end : "stopped";
}

/**
 * Passes the matching entries of a batch to the visitor and empties the batch.
 * Returns false when the visitor asked to stop.
 */
function visitMatches(
  batch: LogEntry[],
  filter: EntryFilter,
  visit: (entry: LogEntry) => boolean,
): boolean {
  const entries = batch.splice(0);
  const matched = filter.matchesAll(entries);

  return entries.every((entry, index) => !matched[index] || visit(entry));
}
