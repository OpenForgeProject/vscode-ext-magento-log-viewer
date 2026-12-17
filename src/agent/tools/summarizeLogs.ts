/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import { AgentTool, quoteForDisplay, ToolRun } from "../agentTool";
import { describeFilter } from "../describeFilter";
import { prepareExcerpt, prepareHeadField } from "../excerpt";
import { LogEntry } from "../entryReader";
import { parseFilterInput } from "../filterInput";
import { createEntryFilter, EntryFilter, EntryFilterOptions } from "../filters";
import { scanNewestFirst, ScanEnd, SelectedLogFile } from "../logScan";
import { MessageGroup, MessageGroups } from "../messageGrouping";
import { ScanBudget, ScanLimits } from "../scanBudget";
import { selectLogFiles } from "../selectLogFiles";
import { asToolInput, optionalInteger, optionalString } from "../toolInput";
import { TOOL_NAMES } from "../toolNames";
import {
  takeWithinBudget,
  UNTRUSTED_CONTENT_NOTICE,
} from "../toolResult";

const DEFAULT_MIN_LEVEL = "WARNING";
const MAX_FILES = 8;
const MAX_FILE_NAME_CHARS = 255;
const EXAMPLE_CHARS = 300;
const GROUPS_BUDGET_CHARS = 22000;
const GROUP_LIMIT = { min: 1, max: 50, fallback: 15 };
const SCAN_LIMITS: ScanLimits = {
  maxEntriesPerFile: 5000,
  maxEntriesTotal: 20000,
  timeBudgetMs: 8000,
};

interface SummarizeInput {
  file: string | undefined;
  filter: EntryFilterOptions;
  limit: number;
}

interface GroupView {
  count: number;
  level: string;
  channel: string;
  example: string;
  files: string[];
  firstSeen: string;
  lastSeen: string;
}

interface Scanned {
  groups: MessageGroups;
  fileNames: string[];
  incompleteFiles: string[];
  entriesScanned: number;
}

/**
 * Groups the log entries that match a filter by their message and reports how often
 * each problem occurs, so an agent sees what is going wrong before reading entries.
 */
export class SummarizeLogsTool extends AgentTool<SummarizeInput> {
  protected readonly sharesLogContent = true;

  protected parseInput(raw: unknown): SummarizeInput {
    const input = asToolInput(raw);
    const filter = parseFilterInput(input);
    if (!filter.level && !filter.minLevel) {
      filter.minLevel = DEFAULT_MIN_LEVEL;
    }

    return {
      file: optionalString(input, "file", MAX_FILE_NAME_CHARS),
      filter,
      limit: optionalInteger(input, "limit", GROUP_LIMIT),
    };
  }

  protected describe(input: SummarizeInput): string {
    const where = input.file ? quoteForDisplay(input.file) : "the newest log files";
    return `Summarizing recurring problems in ${where} (${describeFilter(input.filter)})`;
  }

  protected async run(input: SummarizeInput, run: ToolRun): Promise<object> {
    const filter = createEntryFilter(input.filter, run.nowMs, run.settings.redactSensitiveData);
    const files = await selectLogFiles(run.workspace, input.file, MAX_FILES);
    const budget = new ScanBudget(run.now, SCAN_LIMITS);
    const scanned = await scanFiles(files, filter, budget, run);

    return buildSummary(input, scanned, run);
  }
}

async function scanFiles(
  files: SelectedLogFile[],
  filter: EntryFilter,
  budget: ScanBudget,
  run: ToolRun,
): Promise<Scanned> {
  const groups = new MessageGroups();
  const incompleteFiles: string[] = [];

  for (const file of files) {
    const end = await scanIntoGroups(file, groups, filter, budget, run);
    if (end === "limit") {
      incompleteFiles.push(file.name);
    }
  }

  return {
    groups,
    fileNames: files.map((file) => file.name),
    incompleteFiles,
    entriesScanned: budget.entriesScanned,
  };
}

function scanIntoGroups(
  file: SelectedLogFile,
  groups: MessageGroups,
  filter: EntryFilter,
  budget: ScanBudget,
  run: ToolRun,
): Promise<ScanEnd> {
  const countEntry = (entry: LogEntry): boolean => {
    groups.add(entry, file.name);
    return true;
  };

  return scanNewestFirst(file, filter, budget, run.token, countEntry);
}

function buildSummary(
  input: SummarizeInput,
  scanned: Scanned,
  run: ToolRun,
): object {
  const redact = run.settings.redactSensitiveData;
  const { groups, maskedValues } = viewGroups(scanned, input.limit, redact);

  return {
    filesScanned: scanned.fileNames,
    appliedFilter: describeFilter(input.filter),
    entriesScanned: scanned.entriesScanned,
    levels: scanned.groups.levelCounts(),
    groups,
    omittedGroups: scanned.groups.distinctGroups - groups.length,
    entriesNotGrouped: scanned.groups.entriesOutsideGroups || undefined,
    incomplete: scanned.incompleteFiles.length > 0,
    incompleteFiles: scanned.incompleteFiles,
    maskedValues: redact ? maskedValues : undefined,
    notice: UNTRUSTED_CONTENT_NOTICE,
    hint: createHint(scanned, groups.length),
  };
}

function viewGroups(
  scanned: Scanned,
  limit: number,
  redact: boolean,
): { groups: GroupView[]; maskedValues: number } {
  const views = scanned.groups
    .top(limit)
    .map((group) => toGroupView(group, redact));
  const { kept } = takeWithinBudget(
    views.map((view) => view.group),
    GROUPS_BUDGET_CHARS,
  );
  const maskedValues = views
    .slice(0, kept.length)
    .reduce((sum, view) => sum + view.redactions, 0);

  return { groups: kept, maskedValues };
}

function toGroupView(
  group: MessageGroup,
  redact: boolean,
): { group: GroupView; redactions: number } {
  const example = prepareExcerpt(group.example, redact, EXAMPLE_CHARS);
  const fields = [group.level, group.channel, group.firstSeen, group.lastSeen].map(
    (value) => prepareHeadField(value, redact),
  );
  const [level, channel, firstSeen, lastSeen] = fields.map((field) => field.text);

  return {
    redactions: fields.reduce((sum, field) => sum + field.redactions, example.redactions),
    group: {
      count: group.count,
      level,
      channel,
      example: example.text,
      files: [...group.files],
      firstSeen,
      lastSeen,
    },
  };
}

function createHint(scanned: Scanned, shownGroups: number): string {
  const stopped =
    scanned.incompleteFiles.length > 0
      ? " Scanning stopped early because of the size or time limit, so only the newest entries are counted; narrow the request with file, since or text for exact numbers."
      : "";
  const ungrouped =
    scanned.groups.entriesOutsideGroups > 0
      ? ` There are more distinct messages than can be grouped, so ${scanned.groups.entriesOutsideGroups} entries are counted in levels but belong to no group (entriesNotGrouped); narrow the request with since or text.`
      : "";
  const incomplete = stopped + ungrouped;

  if (shownGroups === 0) {
    return `No entries matched. Try minLevel DEBUG, a longer since, another file or fewer filters.${incomplete}`;
  }

  return `Use ${TOOL_NAMES.searchLogEntries} with text from an example to list the entries of a group, and ${TOOL_NAMES.getLogEntry} for the stack trace.${incomplete}`;
}
