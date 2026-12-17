/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import { promises as fsPromises } from "fs";

export const MAX_REPORT_BYTES = 1024 * 1024;

const NAMED_FIELDS = new Set(["url", "script_name", "report_id"]);

export interface ReportDocument {
  format: "json" | "text";
  message: string | undefined;
  trace: string[];
  url: string | undefined;
  scriptName: string | undefined;
  reportId: string | undefined;
  otherKeys: string[];
  text: string | undefined;
}

export type ReportRead =
  | { tooLarge: false; document: ReportDocument }
  | { tooLarge: true; sizeBytes: number };

/**
 * Reads a report file up to a size limit and parses it. Magento writes reports as JSON:
 * key "0" is the message, the other numeric keys hold the stack trace and "url" and
 * "script_name" describe the request. Anything else is treated as plain text.
 */
export async function readReportFile(
  filePath: string,
  maxBytes: number = MAX_REPORT_BYTES,
): Promise<ReportRead> {
  const handle = await fsPromises.open(filePath, "r");
  try {
    const { size } = await handle.stat();
    if (size > maxBytes) {
      return { tooLarge: true, sizeBytes: size };
    }

    const buffer = Buffer.alloc(size);
    const { bytesRead } = await handle.read(buffer, 0, size, 0);
    const content = buffer.toString("utf8", 0, bytesRead);

    return { tooLarge: false, document: parseReportDocument(content) };
  } finally {
    await handle.close();
  }
}

export function parseReportDocument(content: string): ReportDocument {
  const parsed = tryParseJson(content);
  if (typeof parsed === "string") {
    return jsonDocument({ "0": parsed });
  }
  if (parsed && typeof parsed === "object") {
    return jsonDocument(parsed as Record<string, unknown>);
  }

  return {
    format: "text",
    message: firstLine(content),
    trace: [],
    url: undefined,
    scriptName: undefined,
    reportId: undefined,
    otherKeys: [],
    text: content,
  };
}

function tryParseJson(content: string): unknown {
  try {
    return JSON.parse(content);
  } catch {
    return undefined;
  }
}

function jsonDocument(fields: Record<string, unknown>): ReportDocument {
  const numericKeys = Object.keys(fields)
    .filter((key) => /^\d+$/.test(key))
    .sort((a, b) => Number(a) - Number(b));
  const [messageKey, ...traceKeys] = numericKeys;

  return {
    format: "json",
    message: messageKey === undefined ? undefined : asText(fields[messageKey]),
    trace: traceKeys.flatMap((key) => splitLines(asText(fields[key]))),
    url: asText(fields["url"]),
    scriptName: asText(fields["script_name"]),
    reportId: asText(fields["report_id"]),
    otherKeys: Object.keys(fields).filter(
      (key) => !/^\d+$/.test(key) && !NAMED_FIELDS.has(key),
    ),
    text: undefined,
  };
}

function asText(value: unknown): string | undefined {
  if (typeof value === "string") {
    return value;
  }

  return typeof value === "number" || typeof value === "boolean"
    ? String(value)
    : undefined;
}

function splitLines(text: string | undefined): string[] {
  return text === undefined ? [] : text.split(/\r?\n/);
}

function firstLine(content: string): string | undefined {
  const match = /\S[^\r\n]*/.exec(content);
  return match ? match[0].trim() : undefined;
}
