/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

export async function waitFor(
    condition: () => boolean,
    timeoutMs: number = 5000,
    pollIntervalMs: number = 25,
): Promise<void> {
    const deadline = Date.now() + timeoutMs;

    while (!condition()) {
        if (Date.now() > deadline) {
            throw new Error(`Condition not met within ${timeoutMs}ms`);
        }
        await new Promise(resolve => setTimeout(resolve, pollIntervalMs));
    }
}
