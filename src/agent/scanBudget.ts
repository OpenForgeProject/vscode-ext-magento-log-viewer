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
  private hasTimedOut = false;

  constructor(
    private readonly now: () => number,
    private readonly limits: ScanLimits,
  ) {
    this.deadlineMs = now() + limits.timeBudgetMs;
  }

  get entriesScanned(): number {
    return this.total;
  }

  isOutOfTime(): boolean {
    return this.now() > this.deadlineMs;
  }

  /**
   * True once a check found the time used up; scans use it to tell a file that was
   * read completely from one whose reading was cut short.
   */
  get timedOut(): boolean {
    return this.hasTimedOut;
  }

  checkTime(): boolean {
    this.hasTimedOut = this.hasTimedOut || this.isOutOfTime();
    return this.hasTimedOut;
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
      this.isOutOfTime()
    ) {
      return false;
    }

    this.total++;
    this.inFile++;
    return true;
  }
}
