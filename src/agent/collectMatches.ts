/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as vscode from "vscode";
import { LogEntry } from "./entryReader";
import { EntryFilter } from "./filters";
import { scanNewestFirst, SelectedLogFile } from "./logScan";
import { ScanBudget } from "./scanBudget";

export interface Candidate {
  file: SelectedLogFile;
  entry: LogEntry;
}

export interface Collected {
  candidates: Candidate[];
  incompleteFiles: string[];
}

/**
 * Collects up to `perFileLimit` matching entries from each file, newest first. A file
 * that still has more matches stops at the limit, so the caller can tell that more exist.
 */
export async function collectMatches(
  files: SelectedLogFile[],
  filter: EntryFilter,
  budget: ScanBudget,
  token: vscode.CancellationToken,
  perFileLimit: number,
): Promise<Collected> {
  const candidates: Candidate[] = [];
  const incompleteFiles: string[] = [];

  for (const file of files) {
    let found = 0;
    const end = await scanNewestFirst(file, filter, budget, token, (entry) => {
      candidates.push({ file, entry });
      return ++found < perFileLimit;
    });
    if (end === "limit") {
      incompleteFiles.push(file.name);
    }
  }

  return { candidates, incompleteFiles };
}

/**
 * Orders entries from several files by time, newest first. Entries without a usable
 * timestamp come last and keep their order.
 */
export function sortNewestFirst(candidates: Candidate[]): Candidate[] {
  return [...candidates].sort(compareNewestFirst);
}

function compareNewestFirst(a: Candidate, b: Candidate): number {
  const timeA = a.entry.timestampMs ?? Number.NEGATIVE_INFINITY;
  const timeB = b.entry.timestampMs ?? Number.NEGATIVE_INFINITY;
  if (timeA === timeB) {
    return 0;
  }

  return timeB > timeA ? 1 : -1;
}
