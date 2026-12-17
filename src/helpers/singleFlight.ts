/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

/**
 * Runs an asynchronous computation one at a time. Requests that arrive while it
 * runs are merged into a single follow-up run, so the latest state is always
 * applied and slow computations never pile up.
 */
export class SingleFlightRunner<T> {
  private running = false;
  private rerunRequested = false;
  private disposed = false;

  constructor(
    private readonly compute: () => Promise<T>,
    private readonly apply: (result: T) => void,
  ) {}

  public async run(): Promise<void> {
    if (this.running) {
      this.rerunRequested = true;
      return;
    }

    this.running = true;
    try {
      do {
        this.rerunRequested = false;
        const result = await this.compute();
        if (!this.disposed) {
          this.apply(result);
        }
      } while (this.rerunRequested && !this.disposed);
    } finally {
      this.running = false;
    }
  }

  public dispose(): void {
    this.disposed = true;
  }
}
