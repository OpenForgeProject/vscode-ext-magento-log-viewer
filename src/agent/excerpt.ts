/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import { prepareLogText } from "./redaction";

const SOURCE_FACTOR = 3;
const HEAD_FIELD_CHARS = 64;

export interface Excerpt {
  text: string;
  truncated: boolean;
  redactions: number;
}

/**
 * Prepares a short field of a log entry head, such as the timestamp or the channel.
 * These fields are whatever sits between the brackets and before the colon of the
 * first line, so they are cleaned, masked and shortened like any other log text.
 */
export function prepareHeadField(value: string, redact: boolean): Excerpt {
  return prepareExcerpt(value, redact, HEAD_FIELD_CHARS);
}

export interface PreparedHead {
  time: string;
  level: string;
  channel: string;
  redactions: number;
}

export function prepareEntryHead(
  entry: { timestamp: string; level: string; channel: string },
  redact: boolean,
): PreparedHead {
  const time = prepareHeadField(entry.timestamp, redact);
  const level = prepareHeadField(entry.level.toUpperCase(), redact);
  const channel = prepareHeadField(entry.channel, redact);

  return {
    time: time.text,
    level: level.text,
    channel: channel.text,
    redactions: time.redactions + level.redactions + channel.redactions,
  };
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
