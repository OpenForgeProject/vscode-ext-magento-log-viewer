/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as vscode from "vscode";

/**
 * Maps items with at most `limit` operations running at the same time and stops
 * starting new ones once the token is cancelled.
 */
export async function mapWithLimit<T, R>(
  items: readonly T[],
  limit: number,
  token: vscode.CancellationToken,
  mapper: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array<R>(items.length);
  let next = 0;

  const worker = async (): Promise<void> => {
    while (next < items.length) {
      if (token.isCancellationRequested) {
        throw new vscode.CancellationError();
      }
      const index = next++;
      results[index] = await mapper(items[index]);
    }
  };

  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, worker),
  );

  return results;
}
