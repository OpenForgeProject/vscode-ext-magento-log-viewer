/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as vscode from "vscode";
import { LogEntry, readEntriesNewestFirst } from "./entryReader";
import { EntryFilter } from "./filters";
import { ScanBudget } from "./scanBudget";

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
 * returns false or when the budget is used up.
 */
export async function scanNewestFirst(
  file: SelectedLogFile,
  filter: EntryFilter,
  budget: ScanBudget,
  token: vscode.CancellationToken,
  visit: (entry: LogEntry) => boolean,
): Promise<ScanEnd> {
  budget.startFile();

  for await (const entry of readEntriesNewestFirst(file.path, { token })) {
    if (!budget.take()) {
      return "limit";
    }
    if (filter.isBeforeRange(entry)) {
      return "complete";
    }
    if (filter.matches(entry) && !visit(entry)) {
      return "stopped";
    }
  }

  return "complete";
}
