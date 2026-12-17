/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import { AgentTool, quoteForDisplay, ToolRun } from "../agentTool";
import { Candidate, collectMatches, sortNewestFirst } from "../collectMatches";
import { describeFilter } from "../describeFilter";
import { EntryView, toEntryView } from "../entryView";
import { parseFilterInput } from "../filterInput";
import { createEntryFilter, EntryFilterOptions } from "../filters";
import { lineNumbersFor } from "../lineNumbers";
import { ScanBudget, ScanLimits } from "../scanBudget";
import { selectLogFiles } from "../selectLogFiles";
import { asToolInput, optionalInteger, optionalString } from "../toolInput";
import { TOOL_NAMES } from "../toolNames";
import { takeWithinBudget, UNTRUSTED_CONTENT_NOTICE } from "../toolResult";

const MAX_FILES = 5;
const MAX_FILE_NAME_CHARS = 255;
const ENTRIES_BUDGET_CHARS = 24000;
const LIMIT = { min: 1, max: 50, fallback: 20 };
const SKIP = { min: 0, max: 1000, fallback: 0 };
const TRACE_LINES = { min: 0, max: 50, fallback: 0 };
const MESSAGE_CHARS = { min: 50, max: 2000, fallback: 500 };
const SCAN_LIMITS: ScanLimits = {
  maxEntriesPerFile: 20000,
  maxEntriesTotal: 60000,
  timeBudgetMs: 8000,
};

interface SearchInput {
  file: string | undefined;
  filter: EntryFilterOptions;
  limit: number;
  skip: number;
  traceLines: number;
  maxMessageChars: number;
}

/**
 * Finds log entries by level, text, regular expression and time range and returns them
 * newest first, with the file and line number to read the whole entry afterwards.
 */
export class SearchLogEntriesTool extends AgentTool<SearchInput> {
  protected readonly sharesLogContent = true;

  protected parseInput(raw: unknown): SearchInput {
    const input = asToolInput(raw);

    return {
      file: optionalString(input, "file", MAX_FILE_NAME_CHARS),
      filter: parseFilterInput(input),
      limit: optionalInteger(input, "limit", LIMIT),
      skip: optionalInteger(input, "skip", SKIP),
      traceLines: optionalInteger(input, "traceLines", TRACE_LINES),
      maxMessageChars: optionalInteger(input, "maxMessageChars", MESSAGE_CHARS),
    };
  }

  protected describe(input: SearchInput): string {
    const where = input.file ? quoteForDisplay(input.file) : "the newest log files";
    return `Searching ${where} for up to ${input.limit} entries (${describeFilter(input.filter)})`;
  }

  protected async run(input: SearchInput, run: ToolRun): Promise<object> {
    const filter = createEntryFilter(input.filter, run.nowMs, run.settings.redactSensitiveData);
    const files = await selectLogFiles(run.workspace, input.file, MAX_FILES);
    const budget = new ScanBudget(run.now, SCAN_LIMITS);
    const wanted = input.skip + input.limit;
    const collected = await collectMatches(files, filter, budget, run.token, wanted + 1);
    const sorted = sortNewestFirst(collected.candidates);
    const page = sorted.slice(input.skip, wanted);
    const entries = await viewEntries(page, input, run);

    return {
      filesSearched: files.map((file) => file.name),
      appliedFilter: describeFilter(input.filter),
      entriesScanned: budget.entriesScanned,
      returned: entries.views.length,
      entries: entries.views,
      hasMore: sorted.length > wanted || entries.views.length < page.length,
      nextSkip: input.skip + entries.views.length,
      incomplete: collected.incompleteFiles.length > 0,
      incompleteFiles: collected.incompleteFiles,
      maskedValues: run.settings.redactSensitiveData ? entries.maskedValues : undefined,
      notice: UNTRUSTED_CONTENT_NOTICE,
      hint: createHint(input, entries.views.length, collected.incompleteFiles),
    };
  }
}

async function viewEntries(
  page: Candidate[],
  input: SearchInput,
  run: ToolRun,
): Promise<{ views: EntryView[]; maskedValues: number }> {
  const lines = await lineNumbersFor(page, run.token);
  const options = {
    maxMessageChars: input.maxMessageChars,
    traceLines: input.traceLines,
    redact: run.settings.redactSensitiveData,
  };
  const prepared = page.map((candidate) =>
    toEntryView(candidate, lines.get(candidate), options),
  );
  const { kept } = takeWithinBudget(
    prepared.map((item) => item.view),
    ENTRIES_BUDGET_CHARS,
  );
  const maskedValues = prepared
    .slice(0, kept.length)
    .reduce((sum, item) => sum + item.redactions, 0);

  return { views: kept, maskedValues };
}

function createHint(
  input: SearchInput,
  returned: number,
  incompleteFiles: string[],
): string {
  const incomplete =
    incompleteFiles.length > 0
      ? " Scanning stopped early because of the size or time limit; narrow the search with file, since or until to cover older entries."
      : "";

  if (returned === 0) {
    const none =
      input.skip > 0
        ? "No further entries match."
        : "No entries matched. Check the spelling, remove filters, widen since, or call the summarize tool to see which problems exist.";
    return none + incomplete;
  }

  return `Use ${TOOL_NAMES.getLogEntry} with file and line for the whole entry including the stack trace; set traceLines to see the first lines here. If hasMore is true, call again with skip set to nextSkip.${incomplete}`;
}
