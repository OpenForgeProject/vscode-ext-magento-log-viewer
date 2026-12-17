/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import { prepareLogText } from "./redaction";

const SOURCE_FACTOR = 3;

export interface Excerpt {
  text: string;
  truncated: boolean;
  redactions: number;
}

/**
 * Prepares a piece of log text for an agent: control characters are removed, sensitive
 * values are masked and the result is shortened. Masking happens before shortening, so a
 * secret is never cut in half and shown in part.
 */
export function prepareExcerpt(
  text: string,
  redact: boolean,
  maxChars: number,
): Excerpt {
  const source = text.slice(0, maxChars * SOURCE_FACTOR);
  const prepared = prepareLogText(source, redact);
  const truncated =
    source.length < text.length || prepared.text.length > maxChars;

  return {
    text: truncated ? `${prepared.text.slice(0, maxChars)}...` : prepared.text,
    truncated,
    redactions: prepared.redactions,
  };
}
