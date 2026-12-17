/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

export interface ScanLimits {
  maxEntriesPerFile: number;
  maxEntriesTotal: number;
  timeBudgetMs: number;
}

/**
 * Limits how much work a search may do: entries per file, entries in total and time.
 * Every tool call has one, so a huge or hostile log cannot keep the extension host busy.
 */
export class ScanBudget {
  private readonly deadlineMs: number;
  private total = 0;
  private inFile = 0;

  constructor(
    private readonly now: () => number,
    private readonly limits: ScanLimits,
  ) {
    this.deadlineMs = now() + limits.timeBudgetMs;
  }

  get entriesScanned(): number {
    return this.total;
  }

  startFile(): void {
    this.inFile = 0;
  }

  /**
   * Counts one more entry and tells whether it may still be looked at.
   */
  take(): boolean {
    if (
      this.total >= this.limits.maxEntriesTotal ||
      this.inFile >= this.limits.maxEntriesPerFile ||
      this.now() > this.deadlineMs
    ) {
      return false;
    }

    this.total++;
    this.inFile++;
    return true;
  }
}
