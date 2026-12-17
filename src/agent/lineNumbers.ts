/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import { promises as fsPromises } from "fs";
import * as vscode from "vscode";
import { Candidate } from "./collectMatches";
import { findLineNumbers } from "./entryReader";

export const MAX_NUMBERED_FILE_BYTES = 512 * 1024 * 1024;

/**
 * Finds the 1-based line number of each entry, so an agent can ask for the whole entry
 * afterwards. Files that are too large to count lines in are left without numbers.
 */
export async function lineNumbersFor(
  candidates: readonly Candidate[],
  token: vscode.CancellationToken,
): Promise<Map<Candidate, number>> {
  const result = new Map<Candidate, number>();

  for (const [path, group] of groupByFile(candidates)) {
    if (await isSmallEnough(path)) {
      await numberGroup(path, group, token, result);
    }
  }

  return result;
}

async function numberGroup(
  path: string,
  group: Candidate[],
  token: vscode.CancellationToken,
  result: Map<Candidate, number>,
): Promise<void> {
  const lines = await findLineNumbers(
    path,
    group.map((candidate) => candidate.entry.offset),
    token,
  );

  for (const candidate of group) {
    const line = lines.get(candidate.entry.offset);
    if (line !== undefined) {
      result.set(candidate, line);
    }
  }
}

function groupByFile(
  candidates: readonly Candidate[],
): Map<string, Candidate[]> {
  const groups = new Map<string, Candidate[]>();
  for (const candidate of candidates) {
    const group = groups.get(candidate.file.path) ?? [];
    group.push(candidate);
    groups.set(candidate.file.path, group);
  }

  return groups;
}

async function isSmallEnough(filePath: string): Promise<boolean> {
  try {
    return (await fsPromises.stat(filePath)).size <= MAX_NUMBERED_FILE_BYTES;
  } catch {
    return false;
  }
}
