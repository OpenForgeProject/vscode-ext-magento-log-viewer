/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import { flattenForDisplay, quoteForDisplay } from "./agentTool";
import { EntryFilterOptions } from "./filters";

/**
 * Describes what a filter selects in a short phrase for the confirmation shown to the
 * user, for example: level ERROR and above, containing "payment", since 2h.
 */
export function describeFilter(options: EntryFilterOptions): string {
  const parts: string[] = [];

  if (options.level) {
    parts.push(`level ${flattenForDisplay(options.level).toUpperCase()}`);
  }
  if (options.minLevel) {
    parts.push(`level ${flattenForDisplay(options.minLevel).toUpperCase()} and above`);
  }
  if (options.text) {
    parts.push(`containing ${quoteForDisplay(options.text)}`);
  }
  if (options.regex) {
    parts.push(`matching the pattern ${quoteForDisplay(options.regex)}`);
  }
  if (options.since) {
    parts.push(`since ${quoteForDisplay(options.since)}`);
  }
  if (options.until) {
    parts.push(`until ${quoteForDisplay(options.until)}`);
  }

  return parts.length > 0 ? parts.join(", ") : "all levels";
}
