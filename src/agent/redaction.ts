/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

export interface PreparedText {
  text: string;
  redactions: number;
}

interface RedactionRule {
  pattern: RegExp;
  /** A cheap test that has to pass before the pattern is run at all. */
  trigger: RegExp;
  replacement: (...groups: string[]) => string;
}

const SECRET_KEYS =
  "password|passwd|pwd|passphrase|secret|token|api[_-]?key|access[_-]?key|private[_-]?key|form[_-]?key|authorization|session[_-]?id|phpsessid|credentials|crypt[_-]?key";
const KEY_TRIGGER = /pass|pw|secret|token|key|auth|cred|session/i;

const KEY_CHARS = "[A-Za-z0-9_.-]";
const QUOTE = String.raw`\\?["']`;
const KEY_END = `(?:%5D|\\]|${QUOTE}){0,6}`;
const ASSIGN = String.raw`\s{0,5}(?:=>|[:=])\s{0,5}(?:string\(\d{1,6}\)\s{0,3})?\\?["']?`;
const SECRET_VALUE = String.raw`(?![>=\s]|\[redacted|string\()([^\s"'\\,;&}\])]{1,500})`;

const ANSI_ESCAPES = /\u001b\[[0-9;?]*[ -/]*[@-~]/g;
const CONTROL_CHARACTERS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const BIDIRECTIONAL_CONTROLS = /[\u202A-\u202E\u2066-\u2069]/g;
const CARD_CANDIDATE = /\b(?:\d[ -]?){12,18}\d\b/g;

const keepKey = (_match: string, key: string, separator: string): string =>
  `${key}${separator}[redacted]`;

const REDACTION_RULES: RedactionRule[] = [
  {
    pattern:
      /\b([a-z][a-z0-9+.-]{0,30}:\/\/[^\s:@/]{0,100}:)(?!\[redacted\]@)([^\s/]{1,200})(@)/gi,
    trigger: /:\/\//,
    replacement: (_match, start, _secret, at) => `${start}[redacted]${at}`,
  },
  {
    pattern:
      /\b(Authorization["']?\s{0,5}[:=]\s{0,5}["']?)(?!\[redacted)(?:[A-Za-z][A-Za-z-]{0,30}\s{1,5})?[^\s"',;]{1,2000}/gi,
    trigger: /authorization/i,
    replacement: (_match, start) => `${start}[redacted]`,
  },
  {
    pattern: /\b(Bearer|Basic)\s{1,5}[A-Za-z0-9\-._~+/]{1,2000}={0,2}/gi,
    trigger: /bearer|basic/i,
    replacement: (_match, scheme) => `${scheme} [redacted]`,
  },
  {
    pattern: /\beyJ[A-Za-z0-9_-]{8,2000}\.[A-Za-z0-9_-]{8,2000}\.[A-Za-z0-9_-]{0,2000}/g,
    trigger: /eyJ/,
    replacement: () => "[redacted-jwt]",
  },
  {
    pattern:
      /\b(cookie|set-cookie)(["']?\s{0,5}[:=]\s{0,5}["']?)(?!\s|\[redacted\])[^\r\n"]{1,2000}/gi,
    trigger: /cookie/i,
    replacement: keepKey,
  },
  {
    pattern:
      /-----BEGIN ((?:[A-Z]{1,12} ){0,3}PRIVATE KEY)-----[\s\S]{0,8000}?-----END \1-----/g,
    trigger: /-----BEGIN/,
    replacement: () => "[redacted-private-key]",
  },
  {
    pattern:
      /\b(?:(?:AKIA|ASIA)[0-9A-Z]{16}|sk_(?:live|test)_[0-9a-zA-Z]{16,100}|gh[pousr]_[A-Za-z0-9]{30,100}|xox[abprs]-[A-Za-z0-9-]{10,100})\b/g,
    trigger: /AKIA|ASIA|sk_|gh[pousr]_|xox/,
    replacement: () => "[redacted-token]",
  },
  {
    pattern: /(\/key\/)[0-9a-f]{32,64}(?=[/?#\s"']|$)/g,
    trigger: /\/key\//,
    replacement: (_match, start) => `${start}[redacted]`,
  },
  {
    pattern:
      /\b((?:PDO|mysqli|Redis|Predis\\Client)->(?:__construct|auth|connect|pconnect)\()(?!\[redacted\]\))[^)]{1,500}(\))/g,
    trigger: /->/,
    replacement: (_match, start, end) => `${start}[redacted]${end}`,
  },
  {
    pattern: new RegExp(
      String.raw`\b(s:\d{1,6}:\\?"${KEY_CHARS}{0,30}(?:${SECRET_KEYS})${KEY_CHARS}{0,30}\\?";s:\d{1,6}:\\?")(?!\[redacted\])[^"\\]{1,500}`,
      "gi",
    ),
    trigger: /s:\d/,
    replacement: (_match, start) => `${start}[redacted]`,
  },
  {
    pattern: new RegExp(
      String.raw`(\\?"name\\?"\s{0,3}:\s{0,3}\\?"${KEY_CHARS}{0,30}(?:${SECRET_KEYS})${KEY_CHARS}{0,30}\\?"\s{0,3},\s{0,3}\\?"value\\?"\s{0,3}:\s{0,3}\\?")(?!\[redacted)[^"\\]{1,500}`,
      "gi",
    ),
    trigger: /"value/i,
    replacement: (_match, start) => `${start}[redacted]`,
  },
  {
    pattern: new RegExp(
      `(?<![A-Za-z0-9_.-])(${KEY_CHARS}{0,30}(?:${SECRET_KEYS})${KEY_CHARS}{0,30})(${KEY_END}${ASSIGN})${SECRET_VALUE}`,
      "gi",
    ),
    trigger: KEY_TRIGGER,
    replacement: keepKey,
  },
  {
    pattern: new RegExp(
      `(?<![A-Za-z0-9_.-])(pass|pw)(?![A-Za-z0-9_.-])(${KEY_END}${ASSIGN})${SECRET_VALUE}`,
      "gi",
    ),
    trigger: /pass|pw/i,
    replacement: keepKey,
  },
  {
    pattern:
      /(?<![A-Za-z0-9._%+-])[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9-]{1,63}(?:\.[A-Za-z0-9-]{1,63}){0,8}\.[A-Za-z]{2,24}/g,
    trigger: /@/,
    replacement: () => "[redacted-email]",
  },
];

/**
 * Removes control and terminal escape characters from log text and, when requested,
 * masks values that should not be shared with a language model: passwords, tokens,
 * cookies, credentials in URLs, private keys, email addresses and payment card
 * numbers. Masking is best effort: it recognizes the formats that PHP and Magento
 * commonly write, not every possible way to write a secret.
 */
export function prepareLogText(text: string, redact: boolean): PreparedText {
  if (!redact) {
    return { text: stripControlCharacters(text), redactions: 0 };
  }

  const before = text.includes("\u001b")
    ? redactSensitiveData(text)
    : { text, redactions: 0 };
  const after = redactSensitiveData(stripControlCharacters(before.text));

  return { text: after.text, redactions: before.redactions + after.redactions };
}

function stripControlCharacters(text: string): string {
  return text
    .replace(ANSI_ESCAPES, "")
    .replace(CONTROL_CHARACTERS, "")
    .replace(BIDIRECTIONAL_CONTROLS, "");
}

export function redactSensitiveData(text: string): PreparedText {
  let redactions = 0;
  let result = text;

  for (const rule of REDACTION_RULES) {
    if (!rule.trigger.test(result)) {
      continue;
    }
    result = result.replace(rule.pattern, (...match: string[]) => {
      redactions++;
      return rule.replacement(...match);
    });
  }

  result = result.replace(CARD_CANDIDATE, (candidate) => {
    if (!looksLikeCardNumber(candidate)) {
      return candidate;
    }
    redactions++;
    return "[redacted-card]";
  });

  return { text: result, redactions };
}

function looksLikeCardNumber(candidate: string): boolean {
  const digits = candidate.replace(/[ -]/g, "");
  const separated = digits.length !== candidate.length;
  const longEnough = digits.length >= (separated ? 13 : 15);

  return longEnough && /^[2-6]/.test(digits) && passesLuhnCheck(digits);
}

function passesLuhnCheck(digits: string): boolean {
  let sum = 0;
  for (let index = 0; index < digits.length; index++) {
    let digit = Number(digits[digits.length - 1 - index]);
    if (index % 2 === 1) {
      digit *= 2;
      digit = digit > 9 ? digit - 9 : digit;
    }
    sum += digit;
  }

  return sum % 10 === 0;
}
