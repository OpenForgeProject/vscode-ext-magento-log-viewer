/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import { stripEmptyContext } from '../../agent/entryReader';
import { parseLogEntryHead } from '../../helpers/logEntry';

export interface ExpectedEntry {
    offset: number;
    level: string;
    message: string;
    continuation: string[];
    line: number;
}

/** A plain forward reader that shares no code with the readers under test. */
export function expectedEntries(content: string): ExpectedEntry[] {
    const lines = content.split('\n');
    if (content.endsWith('\n')) {
        lines.pop();
    }

    const entries: ExpectedEntry[] = [];
    let offset = 0;
    lines.forEach((rawLine, index) => {
        const text = rawLine.endsWith('\r') ? rawLine.slice(0, -1) : rawLine;
        const head = parseLogEntryHead(text);
        if (head) {
            entries.push({ offset, level: head.level, message: stripEmptyContext(head.message), continuation: [], line: index + 1 });
        } else if (entries.length > 0) {
            entries[entries.length - 1].continuation.push(text);
        }
        offset += Buffer.byteLength(rawLine) + 1;
    });

    return entries.reverse();
}

export function summarize(entry: { offset: number; level: string; message: string; continuation: string[] }) {
    return { offset: entry.offset, level: entry.level, message: entry.message, continuation: entry.continuation };
}

/**
 * A log file with a random mix of entries, stack trace lines, empty lines, multi-byte
 * text, line endings and a missing final line break. The same seed gives the same file.
 */
export function randomLogContent(seed: number): string {
    let state = seed;
    const next = (max: number) => {
        state = (state * 1103515245 + 12345) & 0x7fffffff;
        return state % max;
    };
    const levels = ['DEBUG', 'INFO', 'WARNING', 'ERROR', 'CRITICAL'];
    const texts = ['plain message', 'Datenbank ü€😀 fehlgeschlagen', 'json {"a":"b"} []', 'x'.repeat(next(120))];
    const lineEnding = next(3) === 0 ? '\r\n' : '\n';
    const lines: string[] = [];
    for (let index = next(3); index > 0; index--) {
        lines.push(`orphan line ${index}`);
    }
    for (let entry = next(12) + 1; entry > 0; entry--) {
        lines.push(`[2025-05-27T19:${10 + next(40)}:17.646000+00:00] main.${levels[next(5)]}: ${texts[next(4)]}`);
        for (let extra = next(5); extra > 0; extra--) {
            lines.push(next(4) === 0 ? '' : `#${extra} /var/www/ü/File${next(99)}.php(${next(500)}): call()`);
        }
    }
    return lines.join(lineEnding) + (next(2) === 0 ? lineEnding : '');
}
