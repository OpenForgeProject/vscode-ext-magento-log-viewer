/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as assert from 'assert';
import { LogEntry } from '../agent/entryReader';
import { AgentToolError } from '../agent/errors';
import {
    compileSearchRegex,
    createEntryFilter,
    EntryFilterOptions,
    parseTimeBoundary,
    rankOfLevel,
} from '../agent/filters';
import { hasAmbiguousRepetition } from '../agent/regexSafety';

suite('Agent Filters Test Suite', () => {
    const NOW = Date.parse('2025-05-27T12:00:00Z');
    const HOUR = 60 * 60 * 1000;

    const entry = (overrides: Partial<LogEntry> = {}): LogEntry => ({
        offset: 0,
        timestamp: '2025-05-27T11:00:00+00:00',
        timestampMs: Date.parse('2025-05-27T11:00:00Z'),
        channel: 'main',
        level: 'ERROR',
        message: 'Payment failed for order 100000042',
        messageTruncated: false,
        continuation: [],
        droppedContinuationLines: 0,
        ...overrides,
    });

    const matches = (options: EntryFilterOptions, candidate: LogEntry = entry()): boolean =>
        createEntryFilter(options, NOW).matches(candidate);

    suite('levels', () => {
        test('ranks levels by severity and treats WARN like WARNING', () => {
            assert.ok(rankOfLevel('debug')! < rankOfLevel('INFO')!);
            assert.ok(rankOfLevel('CRITICAL')! < rankOfLevel('EMERGENCY')!);
            assert.strictEqual(rankOfLevel('warn'), rankOfLevel('WARNING'));
            assert.strictEqual(rankOfLevel('nonsense'), undefined);
        });

        test('level matches exactly and ignores case', () => {
            assert.ok(matches({ level: 'error' }));
            assert.ok(!matches({ level: 'warning' }));
        });

        test('minLevel keeps the level and everything more severe', () => {
            assert.ok(matches({ minLevel: 'ERROR' }, entry({ level: 'CRITICAL' })));
            assert.ok(matches({ minLevel: 'ERROR' }, entry({ level: 'ERROR' })));
            assert.ok(!matches({ minLevel: 'ERROR' }, entry({ level: 'WARNING' })));
        });

        test('minLevel drops entries with an unknown level', () => {
            assert.ok(!matches({ minLevel: 'DEBUG' }, entry({ level: 'CUSTOM' })));
        });

        test('rejects an unknown level with the valid names', () => {
            assert.throws(() => createEntryFilter({ level: 'loud' }, NOW), (error: Error) => {
                assert.ok(error instanceof AgentToolError);
                assert.ok(error.message.includes('EMERGENCY'));
                return true;
            });
        });
    });

    suite('text', () => {
        test('matches the message case-insensitively by default', () => {
            assert.ok(matches({ text: 'PAYMENT FAILED' }));
            assert.ok(!matches({ text: 'refund' }));
        });

        test('honours caseSensitive', () => {
            assert.ok(!matches({ text: 'PAYMENT', caseSensitive: true }));
            assert.ok(matches({ text: 'Payment', caseSensitive: true }));
        });

        test('also searches the stack trace', () => {
            const withTrace = entry({ continuation: ['#0 Magento\\Sales\\Model\\Order->place()'] });
            assert.ok(matches({ text: 'Model\\Order' }, withTrace));
        });

        test('combines text, regex and level with AND', () => {
            assert.ok(matches({ text: 'payment', regex: 'order \\d+', level: 'ERROR' }));
            assert.ok(!matches({ text: 'payment', regex: 'order [a-z]+' }));
        });

        test('a regex is not stateful between entries', () => {
            const filter = createEntryFilter({ regex: 'order' }, NOW);
            assert.ok(filter.matches(entry()));
            assert.ok(filter.matches(entry()));
            assert.ok(filter.matches(entry()));
        });
    });

    suite('time range', () => {
        test('parses durations as a time before now', () => {
            assert.strictEqual(parseTimeBoundary('2h', NOW, 'since'), NOW - 2 * HOUR);
            assert.strictEqual(parseTimeBoundary('30min', NOW, 'since'), NOW - 30 * 60 * 1000);
            assert.strictEqual(parseTimeBoundary('1w', NOW, 'since'), NOW - 7 * 24 * HOUR);
        });

        test('parses ISO dates with and without a time', () => {
            assert.strictEqual(parseTimeBoundary('2025-05-27T10:00:00Z', NOW, 'since'), Date.parse('2025-05-27T10:00:00Z'));
            assert.strictEqual(parseTimeBoundary('2025-05-27', NOW, 'since'), Date.parse('2025-05-27'));
        });

        ['yesterday', '', '0h', '12', '-3h', 'tomorrow at 5', '5 apples'].forEach((input) => {
            test(`rejects "${input}" with a hint about the accepted formats`, () => {
                assert.throws(() => parseTimeBoundary(input, NOW, 'since'), (error: Error) => {
                    assert.ok(error instanceof AgentToolError);
                    assert.ok(error.message.includes('ISO 8601'));
                    return true;
                });
            });
        });

        test('since and until bound the entries inclusively', () => {
            const options = { since: '2025-05-27T10:00:00Z', until: '2025-05-27T11:00:00Z' };
            assert.ok(matches(options, entry({ timestampMs: Date.parse('2025-05-27T10:00:00Z') })));
            assert.ok(matches(options, entry({ timestampMs: Date.parse('2025-05-27T11:00:00Z') })));
            assert.ok(!matches(options, entry({ timestampMs: Date.parse('2025-05-27T09:59:59Z') })));
            assert.ok(!matches(options, entry({ timestampMs: Date.parse('2025-05-27T11:00:01Z') })));
        });

        test('an entry without a usable timestamp never matches a time range', () => {
            assert.ok(!matches({ since: '1d' }, entry({ timestampMs: undefined })));
            assert.ok(matches({ level: 'ERROR' }, entry({ timestampMs: undefined })));
        });

        test('isBeforeRange tells the search when to stop reading older entries', () => {
            const filter = createEntryFilter({ since: '1h' }, NOW);
            assert.ok(filter.isBeforeRange(entry({ timestampMs: NOW - 2 * HOUR })));
            assert.ok(!filter.isBeforeRange(entry({ timestampMs: NOW - 30 * 60 * 1000 })));
            assert.ok(!filter.isBeforeRange(entry({ timestampMs: undefined })));
            assert.ok(!createEntryFilter({}, NOW).isBeforeRange(entry({ timestampMs: 0 })));
        });
    });

    suite('regex safety', () => {
        const dangerous = [
            '(a+)+$',
            '(a*)*b',
            '(.*)*x',
            '(\\w+\\s?)*',
            '(a|aa)+$',
            '(a|a)*',
            '(?:a+)+',
            '((a+)b?)+',
            '(x+x+)+y',
            '(a{1,5})+',
            '(a+){2,}',
            '([a-z]+|\\d+)*',
            '(?=(a+)+)',
            'a{99999}',
            '(a+)+',
            '(?:\\d+\\.?)+',
        ];

        const harmless = [
            'SQLSTATE\\[\\w+\\]',
            '(error|warning): .+failed',
            'Connection (refused|timed out)',
            '\\d{3}',
            '([a-z]+)\\.php',
            '\\(a+\\)+',
            '[(a+]+',
            'order \\d+',
            '(?:foo|bar)\\s+\\w+',
            '(\\w+)\\s*=\\s*(\\d+)',
            'a{3}b{2,4}',
            '^\\[\\d{4}-\\d{2}-\\d{2}',
        ];

        dangerous.forEach((pattern) => {
            test(`rejects ${pattern}`, () => {
                assert.throws(() => compileSearchRegex(pattern, false), AgentToolError);
            });
        });

        harmless.forEach((pattern) => {
            test(`accepts ${pattern}`, () => {
                assert.doesNotThrow(() => compileSearchRegex(pattern, false));
            });
        });

        test('rejects an empty and an overlong pattern', () => {
            assert.throws(() => compileSearchRegex('', false), AgentToolError);
            assert.throws(() => compileSearchRegex('a'.repeat(201), false), AgentToolError);
            assert.doesNotThrow(() => compileSearchRegex('a'.repeat(200), false));
        });

        test('reports a syntax error as a tool error the model can fix', () => {
            assert.throws(() => compileSearchRegex('(unclosed', false), (error: Error) => {
                assert.ok(error instanceof AgentToolError);
                assert.ok(error.message.includes('Invalid regular expression'));
                return true;
            });
        });

        test('compiles case-insensitive unless caseSensitive is set', () => {
            assert.ok(compileSearchRegex('abc', false).test('ABC'));
            assert.ok(!compileSearchRegex('abc', true).test('ABC'));
        });

        test('accepted patterns finish quickly on a hostile entry', () => {
            const hostile = entry({ message: 'a'.repeat(200000) + '!' });
            const started = Date.now();
            harmless.forEach((regex) => matches({ regex }, hostile));
            assert.ok(Date.now() - started < 1000);
        });

        test('a regex only sees the first 4000 characters of an entry', () => {
            const late = entry({ message: 'x'.repeat(4000) + 'needle' });
            assert.ok(!matches({ regex: 'needle' }, late));
            assert.ok(matches({ text: 'needle' }, late));
        });

        test('the scanner skips escapes and character classes', () => {
            assert.strictEqual(hasAmbiguousRepetition('\\(a+\\)+'), false);
            assert.strictEqual(hasAmbiguousRepetition('[)(+*|]+'), false);
            assert.strictEqual(hasAmbiguousRepetition('([)]+)+'), true);
            assert.strictEqual(hasAmbiguousRepetition('(a\\)+)+'), true);
        });

        test('the scanner survives unbalanced and truncated input', () => {
            ['(', ')', '(((', ')))', '\\', '[', '[\\', 'a{', '(a+', 'a+)+', '{1,}'].forEach((pattern) => {
                assert.doesNotThrow(() => hasAmbiguousRepetition(pattern));
            });
        });
    });
});
