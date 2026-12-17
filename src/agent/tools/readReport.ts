/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import { promises as fsPromises } from "fs";
import { AgentTool, quoteForDisplay, ToolRun } from "../agentTool";
import { AgentToolError } from "../errors";
import { Excerpt, prepareExcerpt, prepareHeadField } from "../excerpt";
import { formatByteSize } from "../logFileKind";
import { MAX_REPORT_BYTES, readReportFile, ReportDocument } from "../reportDocument";
import { asToolInput, optionalInteger, requiredString } from "../toolInput";
import { TOOL_NAMES } from "../toolNames";
import { takeWithinBudget, UNTRUSTED_CONTENT_NOTICE } from "../toolResult";

const MAX_PATH_CHARS = 255;
const TRACE_LINE_CHARS = 500;
const TRACE_BUDGET_CHARS = 14000;
const FIELD_CHARS = 300;
const MAX_OTHER_FIELDS = 20;
const REPORT_DIRECTORY_PREFIX = /^(?:\.\/)?var\/report\//;
const TRACE_LINES = { min: 0, max: 300, fallback: 80 };
const MESSAGE_CHARS = { min: 50, max: 6000, fallback: 2000 };

interface ReadReportInput {
  path: string;
  traceLines: number;
  maxMessageChars: number;
}

interface ReportView {
  fields: Record<string, unknown>;
  redactions: number;
}

/**
 * Returns one error report from var/report: its message, the request that caused it and
 * the stack trace.
 */
export class ReadReportTool extends AgentTool<ReadReportInput> {
  protected readonly sharesLogContent = true;

  protected parseInput(raw: unknown): ReadReportInput {
    const input = asToolInput(raw);
    const path = requiredString(input, "path", MAX_PATH_CHARS);

    return {
      path: path.trim().replace(REPORT_DIRECTORY_PREFIX, ""),
      traceLines: optionalInteger(input, "traceLines", TRACE_LINES),
      maxMessageChars: optionalInteger(input, "maxMessageChars", MESSAGE_CHARS),
    };
  }

  protected describe(input: ReadReportInput): string {
    return `Reading the Magento error report ${quoteForDisplay(input.path)} with its stack trace`;
  }

  protected async run(input: ReadReportInput, run: ToolRun): Promise<object> {
    const filePath = await run.workspace.resolveReportFile(input.path);
    const stats = await fsPromises.stat(filePath);
    const read = await readReportFile(filePath);
    if (read.tooLarge) {
      throw new AgentToolError(
        `The report ${input.path} is ${formatByteSize(read.sizeBytes)}, which is more than the ${formatByteSize(MAX_REPORT_BYTES)} that can be read.`,
      );
    }

    const redact = run.settings.redactSensitiveData;
    const view = viewDocument(read.document, input, redact);

    return {
      path: input.path,
      modified: new Date(stats.mtimeMs).toISOString(),
      size: formatByteSize(stats.size),
      format: read.document.format,
      ...view.fields,
      maskedValues: redact ? view.redactions : undefined,
      notice: UNTRUSTED_CONTENT_NOTICE,
      hint: `Use ${TOOL_NAMES.searchLogEntries} with a distinctive part of the message to see whether the same problem is in the logs.`,
    };
  }
}

function viewDocument(
  document: ReportDocument,
  input: ReadReportInput,
  redact: boolean,
): ReportView {
  const excerpts = {
    message: prepareExcerpt(document.message ?? "", redact, input.maxMessageChars),
    url: prepareExcerpt(document.url ?? "", redact, FIELD_CHARS),
    scriptName: prepareExcerpt(document.scriptName ?? "", redact, FIELD_CHARS),
    reportId: prepareExcerpt(document.reportId ?? "", redact, FIELD_CHARS),
    text: prepareExcerpt(document.text ?? "", redact, input.maxMessageChars),
  };
  const trace = prepareTrace(document.trace, input.traceLines, redact);
  const redactions = Object.values(excerpts).reduce(
    (sum, excerpt) => sum + excerpt.redactions,
    trace.redactions,
  );

  return { redactions, fields: toFields(document, excerpts, trace.lines, redact) };
}

function toFields(
  document: ReportDocument,
  excerpts: Record<"message" | "url" | "scriptName" | "reportId" | "text", Excerpt>,
  traceLines: string[],
  redact: boolean,
): Record<string, unknown> {
  const otherFields = document.otherKeys
    .slice(0, MAX_OTHER_FIELDS)
    .map((key) => prepareHeadField(key, redact).text);

  return {
    message: excerpts.message.text || undefined,
    url: excerpts.url.text || undefined,
    scriptName: excerpts.scriptName.text || undefined,
    reportId: excerpts.reportId.text || undefined,
    traceLineCount: document.trace.length || undefined,
    trace: traceLines.length > 0 ? traceLines : undefined,
    traceLinesNotShown: document.trace.length - traceLines.length || undefined,
    otherFields: otherFields.length > 0 ? otherFields : undefined,
    text: document.format === "text" ? excerpts.text.text : undefined,
  };
}

function prepareTrace(
  trace: string[],
  traceLines: number,
  redact: boolean,
): { lines: string[]; redactions: number } {
  const prepared = trace
    .slice(0, traceLines)
    .map((text) => prepareExcerpt(text, redact, TRACE_LINE_CHARS));
  const { kept } = takeWithinBudget(
    prepared.map((excerpt) => excerpt.text),
    TRACE_BUDGET_CHARS,
  );

  return {
    lines: kept,
    redactions: prepared
      .slice(0, kept.length)
      .reduce((sum, excerpt) => sum + excerpt.redactions, 0),
  };
}
