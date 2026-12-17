/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-2026 OpenForge Project Contributors
 */

import * as vscode from "vscode";
import { LogItem } from "../logItem";
import { getIconForLogLevel, formatTimestamp } from "../helpers/logParser";
import { assignTopic } from "../helpers/topics";
import { parseLogLine } from "../helpers/logEntry";

export interface LogEntry {
  message: string;
  line: string;
  lineNumber: number;
}

export function groupLogEntries(
  groupByMessage: boolean,
  matchesSearchTerm: (text: string) => boolean,
  lines: string[],
  filePath: string,
): LogItem[] {
  const entriesByLevel = collectEntriesByLevel(lines, matchesSearchTerm);

  return Array.from(entriesByLevel.entries())
    .map(([level, entries]) =>
      createLevelGroup(level, entries, groupByMessage, filePath),
    )
    .sort((a, b) => a.label.localeCompare(b.label));
}

function collectEntriesByLevel(
  lines: string[],
  matchesSearchTerm: (text: string) => boolean,
): Map<string, LogEntry[]> {
  const entriesByLevel = new Map<string, LogEntry[]>();

  lines.forEach((line, index) => {
    const parsedLine = parseLogLine(line);
    if (!parsedLine) {
      return;
    }

    const { level, message } = parsedLine;
    if (matchesSearchTerm(line) || matchesSearchTerm(message)) {
      const entries = entriesByLevel.get(level) || [];
      entries.push({ message, line, lineNumber: index });
      entriesByLevel.set(level, entries);
    }
  });

  return entriesByLevel;
}

function createLevelGroup(
  level: string,
  entries: LogEntry[],
  groupByMessage: boolean,
  filePath: string,
): LogItem {
  const children = groupByMessage
    ? createTopicGroups(entries, filePath)
    : createLogEntryItems(entries, filePath);

  const levelGroup = new LogItem(
    level,
    vscode.TreeItemCollapsibleState.Collapsed,
    undefined,
    children,
  ).withEntryCount(entries.length);
  levelGroup.iconPath = getIconForLogLevel(level);
  return levelGroup;
}

function createTopicGroups(entries: LogEntry[], filePath: string): LogItem[] {
  return Array.from(groupByTopics(entries).entries())
    .map(([topic, topicEntries]) =>
      new LogItem(
        topic,
        vscode.TreeItemCollapsibleState.Collapsed,
        undefined,
        createLogEntryItems(topicEntries, filePath),
      ).withEntryCount(topicEntries.length),
    )
    .sort(compareTopicGroups);
}

function compareTopicGroups(a: LogItem, b: LogItem): number {
  if (a.label.startsWith("Other")) {
    return 1;
  }
  if (b.label.startsWith("Other")) {
    return -1;
  }
  return a.label.localeCompare(b.label);
}

function createLogEntryItems(entries: LogEntry[], filePath: string): LogItem[] {
  return [...entries]
    .sort((a, b) => a.lineNumber - b.lineNumber)
    .map((entry) => createLogEntryItem(entry, filePath));
}

function groupByTopics(entries: LogEntry[]): Map<string, LogEntry[]> {
  const groupedByTopic = new Map<string, LogEntry[]>();

  for (const entry of entries) {
    const topic = assignTopic(entry.message);
    const topicEntries = groupedByTopic.get(topic) || [];
    topicEntries.push(entry);
    groupedByTopic.set(topic, topicEntries);
  }

  return groupedByTopic;
}

function createLogEntryItem(entry: LogEntry, filePath: string): LogItem {
  const lineNumber = (entry.lineNumber + 1).toString().padStart(2, "0");
  const formattedLine = formatTimestamp(entry.line);
  return new LogItem(
    `Line ${lineNumber}:  ${formattedLine}`,
    vscode.TreeItemCollapsibleState.None,
    {
      command: "magento-log-viewer.openFileAtLine",
      title: "Open Log File at Line",
      arguments: [filePath, entry.lineNumber],
    },
    undefined,
    undefined,
    "logEntry",
    entry.line,
  );
}
