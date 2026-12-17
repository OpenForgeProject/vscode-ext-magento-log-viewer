/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

export interface LogLineOptions {
    timestamp?: string;
    channel?: string;
    trace?: string[];
}

export function logEntryText(level: string, message: string, options: LogLineOptions = {}): string {
    const { timestamp = '2025-05-27T10:00:00+00:00', channel = 'main', trace = [] } = options;
    return [`[${timestamp}] ${channel}.${level}: ${message} [] []`, ...trace].join('\n') + '\n';
}

/**
 * Builds a log file whose entries are one minute apart, oldest first.
 */
export function buildLog(
    entries: Array<{ level: string; message: string; trace?: string[]; channel?: string }>,
    start = '2025-05-27T10:00:00Z',
): string {
    return entries
        .map((entry, index) => {
            const timestamp = new Date(Date.parse(start) + index * 60000).toISOString().replace('.000Z', '+00:00');
            return logEntryText(entry.level, entry.message, { timestamp, trace: entry.trace, channel: entry.channel });
        })
        .join('');
}
