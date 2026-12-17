/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import { EntryFilterOptions } from "./filters";
import { optionalBoolean, optionalString, ToolInput } from "./toolInput";

const MAX_LEVEL_CHARS = 20;
const MAX_TEXT_CHARS = 500;
const MAX_REGEX_INPUT_CHARS = 500;
const MAX_TIME_CHARS = 64;

/**
 * Reads the parameters that select log entries from the input of a tool. They are the
 * same for every tool that searches logs.
 */
export function parseFilterInput(input: ToolInput): EntryFilterOptions {
  return {
    level: optionalString(input, "level", MAX_LEVEL_CHARS),
    minLevel: optionalString(input, "minLevel", MAX_LEVEL_CHARS),
    text: optionalString(input, "text", MAX_TEXT_CHARS),
    regex: optionalString(input, "regex", MAX_REGEX_INPUT_CHARS),
    caseSensitive: optionalBoolean(input, "caseSensitive", false),
    since: optionalString(input, "since", MAX_TIME_CHARS),
    until: optionalString(input, "until", MAX_TIME_CHARS),
  };
}
