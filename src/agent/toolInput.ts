/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import { AgentToolError } from "./errors";

export type ToolInput = Readonly<Record<string, unknown>>;

export interface IntegerRule {
  min: number;
  max: number;
  fallback: number;
}

/**
 * Tool input comes from a language model, so nothing about its shape is assumed.
 * Missing input counts as an empty object; anything else that is not an object is refused.
 */
export function asToolInput(raw: unknown): ToolInput {
  if (raw === undefined || raw === null) {
    return {};
  }
  if (typeof raw !== "object" || Array.isArray(raw)) {
    throw new AgentToolError(
      "The tool input has to be a JSON object with the documented parameters.",
    );
  }

  return raw as ToolInput;
}

export function optionalString(
  input: ToolInput,
  key: string,
  maxLength: number,
): string | undefined {
  const value = input[key];
  if (value === undefined || value === null || value === "") {
    return undefined;
  }
  if (typeof value !== "string") {
    throw new AgentToolError(`"${key}" has to be a string.`);
  }
  if (value.length > maxLength) {
    throw new AgentToolError(
      `"${key}" is too long: at most ${maxLength} characters are allowed.`,
    );
  }

  return value;
}

export function requiredString(
  input: ToolInput,
  key: string,
  maxLength: number,
): string {
  const value = optionalString(input, key, maxLength);
  if (value === undefined || value.trim() === "") {
    throw new AgentToolError(`"${key}" is required.`);
  }

  return value;
}

export function optionalInteger(
  input: ToolInput,
  key: string,
  rule: IntegerRule,
): number {
  const value = input[key];
  if (value === undefined || value === null) {
    return rule.fallback;
  }

  return checkedInteger(value, key, rule);
}

export function requiredInteger(
  input: ToolInput,
  key: string,
  rule: Omit<IntegerRule, "fallback">,
): number {
  const value = input[key];
  if (value === undefined || value === null) {
    throw new AgentToolError(`"${key}" is required.`);
  }

  return checkedInteger(value, key, { ...rule, fallback: rule.min });
}

function checkedInteger(value: unknown, key: string, rule: IntegerRule): number {
  if (typeof value !== "number" || !Number.isInteger(value)) {
    throw new AgentToolError(`"${key}" has to be a whole number.`);
  }
  if (value < rule.min || value > rule.max) {
    throw new AgentToolError(
      `"${key}" has to be between ${rule.min} and ${rule.max}.`,
    );
  }

  return value;
}

export function optionalBoolean(
  input: ToolInput,
  key: string,
  fallback: boolean,
): boolean {
  const value = input[key];
  if (value === undefined || value === null) {
    return fallback;
  }
  if (typeof value !== "boolean") {
    throw new AgentToolError(`"${key}" has to be true or false.`);
  }

  return value;
}
