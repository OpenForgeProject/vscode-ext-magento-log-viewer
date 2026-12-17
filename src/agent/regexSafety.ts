/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

const UNBOUNDED_REPEAT = /^(?:[+*]|\{\d+,\d*\})/;

/**
 * Detects groups that are repeated without an upper bound and that contain a repetition
 * or an alternation themselves, such as (a+)+, ((a+)b?)* or (a|aa)+. Backtracking
 * engines need exponential time for them on certain inputs and JavaScript cannot
 * interrupt a running regular expression, so such patterns must never be executed.
 */
export function hasAmbiguousRepetition(pattern: string): boolean {
  const openGroups: boolean[] = [];
  let index = 0;

  while (index < pattern.length) {
    const char = pattern[index];
    if (char === "\\") {
      index += 2;
    } else if (char === "[") {
      index = endOfCharacterClass(pattern, index);
    } else {
      if (isRepeatedAmbiguousGroup(pattern, index, char, openGroups)) {
        return true;
      }
      index++;
    }
  }

  return false;
}

function isRepeatedAmbiguousGroup(
  pattern: string,
  index: number,
  char: string,
  openGroups: boolean[],
): boolean {
  if (char === "(") {
    openGroups.push(false);
  } else if (char === ")") {
    const isAmbiguous = openGroups.pop() ?? false;
    if (isAmbiguous && UNBOUNDED_REPEAT.test(pattern.slice(index + 1, index + 14))) {
      return true;
    }
    markOpenGroup(openGroups, isAmbiguous);
  } else if (char === "|" || UNBOUNDED_REPEAT.test(pattern.slice(index, index + 13))) {
    markOpenGroup(openGroups, true);
  }

  return false;
}

function markOpenGroup(openGroups: boolean[], isAmbiguous: boolean): void {
  if (isAmbiguous && openGroups.length > 0) {
    openGroups[openGroups.length - 1] = true;
  }
}

function endOfCharacterClass(pattern: string, start: number): number {
  let index = start + 1;
  while (index < pattern.length && pattern[index] !== "]") {
    index += pattern[index] === "\\" ? 2 : 1;
  }

  return index + 1;
}
