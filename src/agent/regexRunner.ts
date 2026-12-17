/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as vm from "vm";
import { AgentToolError } from "./errors";

const BATCH_TIMEOUT_MS = 400;

const sandbox = vm.createContext({ pattern: undefined, inputs: [] });
const testAll = new vm.Script(
  "(function () { const results = []; for (let i = 0; i < inputs.length; i++) { results.push(pattern.test(inputs[i])); } return results; })()",
);

/**
 * Tests a regular expression against several texts and gives up when that takes too
 * long. A regular expression that comes from a language model can take exponential
 * time on some text, and JavaScript cannot interrupt a regular expression that runs
 * in the extension host, but it can interrupt one that runs in a script with a timeout.
 * Several texts share one script run, because starting a run with a timeout costs
 * about as much as testing a hundred ordinary texts.
 */
export function testRegexAgainstAll(
  pattern: RegExp,
  inputs: readonly string[],
  timeoutMs: number = BATCH_TIMEOUT_MS,
): boolean[] {
  sandbox.pattern = pattern;
  sandbox.inputs = inputs;

  try {
    return Array.from(testAll.runInContext(sandbox, { timeout: timeoutMs }) as boolean[]);
  } catch (error) {
    throw isTimeout(error) ? tooSlow() : error;
  } finally {
    sandbox.pattern = undefined;
    sandbox.inputs = [];
  }
}

function isTimeout(error: unknown): boolean {
  return (error as { code?: string } | null)?.code === "ERR_SCRIPT_EXECUTION_TIMEOUT";
}

function tooSlow(): AgentToolError {
  return new AgentToolError(
    "The regular expression took too long on this log and was stopped. Use a simpler pattern, avoid several .* in a row and repeated groups, or search with the text parameter.",
  );
}
