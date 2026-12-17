/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

/**
 * Runs an action at most once per interval. The first trigger runs immediately,
 * triggers inside the interval are merged into one run at its end.
 */
export class LeadingTrailingThrottle {
  private lastRunAt = Number.NEGATIVE_INFINITY;
  private pendingTimer: NodeJS.Timeout | undefined;

  constructor(
    private readonly action: () => void,
    private readonly intervalMs: number,
  ) {}

  public trigger(): void {
    if (this.pendingTimer) {
      return;
    }

    const remainingMs = this.intervalMs - (Date.now() - this.lastRunAt);
    if (remainingMs <= 0) {
      this.run();
      return;
    }

    this.pendingTimer = setTimeout(() => {
      this.pendingTimer = undefined;
      this.run();
    }, remainingMs);
  }

  public dispose(): void {
    if (this.pendingTimer) {
      clearTimeout(this.pendingTimer);
      this.pendingTimer = undefined;
    }
  }

  private run(): void {
    this.lastRunAt = Date.now();
    this.action();
  }
}
