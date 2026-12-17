/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

/**
 * An error whose message is written for a language model: it says what was wrong
 * and what to try next. Messages never contain stack traces or internal details.
 */
export class AgentToolError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AgentToolError";
  }
}
