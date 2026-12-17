/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import { AgentTool, quoteForDisplay, ToolRun } from "../agentTool";
import { prepareExcerpt } from "../excerpt";
import { parseTimeBoundary } from "../filters";
import { formatByteSize } from "../logFileKind";
import { mapWithLimit } from "../mapWithLimit";
import { prepareLogText } from "../redaction";
import { readReportFile, ReportDocument } from "../reportDocument";
import { asToolInput, optionalInteger, optionalString } from "../toolInput";
import { TOOL_NAMES } from "../toolNames";
import { takeWithinBudget, UNTRUSTED_CONTENT_NOTICE } from "../toolResult";
import { ReportFileInfo } from "../workspaceAccess";

const MAX_LISTED_FILES = 2000;
const MAX_CONTENT_READS = 300;
const MAX_TITLE_BYTES = 256 * 1024;
const MAX_SEARCHABLE_CHARS = 2000;
const READ_CONCURRENCY = 4;
const READ_TIME_BUDGET_MS = 6000;
const TITLE_CHARS = 200;
const LIST_BUDGET_CHARS = 22000;
const MAX_TEXT_CHARS = 200;
const MAX_TIME_CHARS = 64;
const LIMIT = { min: 1, max: 100, fallback: 30 };

interface ListReportsInput {
  limit: number;
  text: string | undefined;
  since: string | undefined;
  until: string | undefined;
}

interface ReportSummary {
  path: string;
  modified: string;
  size: string;
  title?: string;
  url?: string;
}

interface Summarized {
  summary: ReportSummary;
  searchable: string;
  redactions: number;
}

interface Summaries {
  items: Summarized[];
  incomplete: boolean;
}

/**
 * Lists the error reports in var/report, newest first, with the message of each report
 * so an agent can pick the ones that are worth reading.
 */
export class ListReportsTool extends AgentTool<ListReportsInput> {
  protected readonly sharesLogContent = true;

  protected parseInput(raw: unknown): ListReportsInput {
    const input = asToolInput(raw);

    return {
      limit: optionalInteger(input, "limit", LIMIT),
      text: optionalString(input, "text", MAX_TEXT_CHARS),
      since: optionalString(input, "since", MAX_TIME_CHARS),
      until: optionalString(input, "until", MAX_TIME_CHARS),
    };
  }

  protected describe(input: ListReportsInput): string {
    const filters = [
      input.text ? `containing ${quoteForDisplay(input.text)}` : "",
      input.since ? `since ${quoteForDisplay(input.since)}` : "",
      input.until ? `until ${quoteForDisplay(input.until)}` : "",
    ].filter(Boolean);
    const suffix = filters.length > 0 ? ` (${filters.join(", ")})` : "";

    return `Listing the newest Magento error reports with their messages${suffix}`;
  }

  protected async run(input: ListReportsInput, run: ToolRun): Promise<object> {
    const listing = await run.workspace.listReportFiles(MAX_LISTED_FILES);
    const files = filterByTime(listing.files, input, run.nowMs);
    const summaries = await summarizeReports(files, input, run);

    return buildListing(summaries, listing.truncated, run.settings.redactSensitiveData);
  }
}

function buildListing(
  summaries: Summaries,
  listingTruncated: boolean,
  redact: boolean,
): object {
  const { kept } = takeWithinBudget(
    summaries.items.map((item) => item.summary),
    LIST_BUDGET_CHARS,
  );
  const maskedValues = summaries.items
    .slice(0, kept.length)
    .reduce((sum, item) => sum + item.redactions, 0);

  return {
    directory: "var/report",
    returned: kept.length,
    reports: kept,
    omittedBySize: summaries.items.length - kept.length,
    listingTruncated,
    incomplete: summaries.incomplete,
    maskedValues: redact ? maskedValues : undefined,
    notice: UNTRUSTED_CONTENT_NOTICE,
    hint: createHint(kept.length, listingTruncated, summaries.incomplete),
  };
}

function filterByTime(
  files: ReportFileInfo[],
  input: ListReportsInput,
  nowMs: number,
): ReportFileInfo[] {
  const since = input.since ? parseTimeBoundary(input.since, nowMs, "since") : undefined;
  const until = input.until ? parseTimeBoundary(input.until, nowMs, "until") : undefined;

  return files
    .filter(
      (file) =>
        (since === undefined || file.modifiedMs >= since) &&
        (until === undefined || file.modifiedMs <= until),
    )
    .sort((a, b) => b.modifiedMs - a.modifiedMs);
}

async function summarizeReports(
  files: ReportFileInfo[],
  input: ListReportsInput,
  run: ToolRun,
): Promise<Summaries> {
  const needle = input.text?.toLowerCase();
  const candidates = needle
    ? pathMatchesFirst(files, needle).slice(0, MAX_CONTENT_READS)
    : files.slice(0, input.limit);
  const read = await readSummaries(candidates, run, needle !== undefined);
  const matching = needle
    ? read.items.filter((item) => item.searchable.toLowerCase().includes(needle))
    : read.items;

  return {
    items: matching.sort(byNewestSummary).slice(0, input.limit),
    incomplete: read.incomplete || (needle !== undefined && files.length > candidates.length),
  };
}

/**
 * The id of a report is its file name, so reports whose path matches are read first
 * and are found even when the directory holds more reports than can be read.
 */
function pathMatchesFirst(files: ReportFileInfo[], needle: string): ReportFileInfo[] {
  const matches = files.filter((file) => file.path.toLowerCase().includes(needle));
  const others = files.filter((file) => !file.path.toLowerCase().includes(needle));

  return [...matches, ...others];
}

function byNewestSummary(a: Summarized, b: Summarized): number {
  return b.summary.modified.localeCompare(a.summary.modified);
}

async function readSummaries(
  files: ReportFileInfo[],
  run: ToolRun,
  searching: boolean,
): Promise<Summaries> {
  const deadline = run.now() + READ_TIME_BUDGET_MS;
  let incomplete = false;

  const results = await mapWithLimit(files, READ_CONCURRENCY, run.token, async (file) => {
    if (run.now() > deadline) {
      incomplete = true;
      return undefined;
    }

    return summarizeReport(file, run, searching);
  });

  return {
    items: results.filter((item): item is Summarized => item !== undefined),
    incomplete,
  };
}

async function summarizeReport(
  file: ReportFileInfo,
  run: ToolRun,
  searching: boolean,
): Promise<Summarized> {
  const summary: ReportSummary = {
    path: file.path,
    modified: new Date(file.modifiedMs).toISOString(),
    size: formatByteSize(file.sizeBytes),
  };
  const document = await readDocument(file, run);

  return document
    ? describeDocument(summary, document, run.settings.redactSensitiveData, searching)
    : { summary, searchable: searching ? file.path : "", redactions: 0 };
}

async function readDocument(
  file: ReportFileInfo,
  run: ToolRun,
): Promise<ReportDocument | undefined> {
  if (file.sizeBytes > MAX_TITLE_BYTES) {
    return undefined;
  }

  try {
    const filePath = await run.workspace.resolveReportFile(file.path);
    const read = await readReportFile(filePath, MAX_TITLE_BYTES);
    return read.tooLarge ? undefined : read.document;
  } catch {
    return undefined;
  }
}

function describeDocument(
  summary: ReportSummary,
  document: ReportDocument,
  redact: boolean,
  searching: boolean,
): Summarized {
  const title = prepareExcerpt(document.message ?? "", redact, TITLE_CHARS);
  const url = prepareExcerpt(document.url ?? "", redact, TITLE_CHARS);

  return {
    summary: { ...summary, title: title.text || undefined, url: url.text || undefined },
    searchable: searching ? searchableReportText(summary.path, document, redact) : "",
    redactions: title.redactions + url.redactions,
  };
}

function searchableReportText(
  path: string,
  document: ReportDocument,
  redact: boolean,
): string {
  const content = [document.message, document.url, document.reportId]
    .filter((part): part is string => part !== undefined)
    .join("\n")
    .slice(0, MAX_SEARCHABLE_CHARS);

  return `${path}\n${prepareLogText(content, redact).text}`;
}

function createHint(shown: number, listingTruncated: boolean, incomplete: boolean): string {
  if (shown === 0) {
    return "No reports found. var/report may be empty, or the filters are too narrow.";
  }

  const truncated = listingTruncated
    ? ` var/report has more than ${MAX_LISTED_FILES} files, so only some of them were listed.`
    : "";
  const stopped = incomplete
    ? " Not all reports could be checked within the size and time limit; narrow the request with since."
    : "";

  return `Use ${TOOL_NAMES.readReport} with a path from this list to read the message, request and stack trace of one report.${truncated}${stopped}`;
}
