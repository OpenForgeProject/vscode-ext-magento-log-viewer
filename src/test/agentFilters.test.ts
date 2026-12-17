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

    const matches = (options: EntryFilterOptions, candidate: LogEntry = entry(), redact = false): boolean =>
        createEntryFilter(options, NOW, redact).matches(candidate);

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

    suite('masked text', () => {
        const secretEntry = entry({
            message: 'Login failed password=hunter2 for jane.doe@example.com',
            continuation: ['#0 connect(mysql://magento:s3cr3t@db/shop)'],
        });

        test('text and regex cannot be used to probe for a value that is masked', () => {
            ['hunter2', 'jane.doe', 's3cr3t', 'password=h'].forEach((probe) => {
                assert.ok(!matches({ text: probe }, secretEntry, true), `text ${probe}`);
            });
            ['hunter\\d', 'jane\\.doe@', 's3cr\\dt', 'password=h'].forEach((probe) => {
                assert.ok(!matches({ regex: probe }, secretEntry, true), `regex ${probe}`);
            });
        });

        test('they still find the text around a masked value', () => {
            assert.ok(matches({ text: 'Login failed' }, secretEntry, true));
            assert.ok(matches({ text: 'password=[redacted]' }, secretEntry, true));
            assert.ok(matches({ regex: 'for \\[redacted-email\\]' }, secretEntry, true));
            assert.ok(matches({ text: 'mysql://magento' }, secretEntry, true));
        });

        test('they see the real text when masking is off', () => {
            assert.ok(matches({ text: 'hunter2' }, secretEntry, false));
            assert.ok(matches({ regex: 's3cr\\dt' }, secretEntry, false));
        });

        test('only the first 4000 characters are searched while masking, 20000 otherwise', () => {
            const late = entry({ message: 'x'.repeat(5000) + ' needle' });
            assert.ok(!matches({ text: 'needle' }, late, true));
            assert.ok(matches({ text: 'needle' }, late, false));
            assert.ok(!matches({ text: 'needle' }, entry({ message: 'x'.repeat(21000) + ' needle' }), false));
        });

        test('searching masked text stays fast for entries with a long trace', () => {
            const trace = Array.from({ length: 200 }, (_, index) => `#${index} /var/www/html/vendor/magento/framework/App/Http.php(${index}): launch()`);
            const heavy = entry({ message: 'Payment failed', continuation: trace });
            const started = Date.now();
            for (let index = 0; index < 2000; index++) {
                matches({ text: 'no such text' }, heavy, true);
            }
            assert.ok(Date.now() - started < 2000, `took ${Date.now() - started} ms`);
        });

        test('an entry is only turned into text when a text or regex filter is given', () => {
            const hostile = entry({ continuation: new Array<string>(200000).fill('x'.repeat(2000)) });
            const started = Date.now();
            for (let index = 0; index < 100; index++) {
                matches({ level: 'ERROR' }, hostile, true);
            }
            assert.ok(Date.now() - started < 200);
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

        const unknownToStaticAnalysis = (pattern: string): string => Array.from(pattern).join('');

        dangerous.forEach((pattern) => {
            test(`rejects ${pattern}`, () => {
                assert.throws(() => compileSearchRegex(unknownToStaticAnalysis(pattern), false), AgentToolError);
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

    suite('a regex that takes too long', () => {
        const slowPatterns: Array<[string, string]> = [
            ['.*.*.*.*.*.*.*.*.*Z', 'a'.repeat(60)],
            ['(.?){40}.{40}Z', 'a'.repeat(60)],
            ['(a+){30}b', 'a'.repeat(45)],
            ['(.+)(.+)(.+)(.+)(.+)(.+)(.+)(.+)Z', 'a'.repeat(200)],
            ['(x*y*z*){5}Q', 'x'.repeat(60)],
            ['(?:.*?){10}Z', 'a'.repeat(3000)],
        ];

        slowPatterns.forEach(([pattern, text]) => {
            test(`stops ${pattern} with an error the model can act on`, () => {
                const started = Date.now();

                assert.throws(
                    () => matches({ regex: pattern }, entry({ message: text })),
                    (error: Error) => error instanceof AgentToolError && /took too long/.test(error.message),
                );
                assert.ok(Date.now() - started < 2000, `took ${Date.now() - started} ms`);
            });
        });

        test('stops a slow regex for a whole batch at once and stays usable afterwards', () => {
            const filter = createEntryFilter({ regex: '.*.*.*.*.*.*.*.*.*Z' }, NOW);
            const batch = Array.from({ length: 64 }, () => entry({ message: 'a'.repeat(60) }));

            assert.throws(() => filter.matchesAll(batch), AgentToolError);
            assert.ok(matches({ regex: 'order \\d+' }, entry()));
            assert.ok(!matches({ regex: 'refund' }, entry()));
        });

        test('matchesAll gives the same answers as matches for every entry', () => {
            const entries = [
                entry({ message: 'Payment failed for order 1', level: 'ERROR' }),
                entry({ message: 'Payment slow for order 2', level: 'WARNING' }),
                entry({ message: 'Refund done', level: 'ERROR' }),
                entry({ message: 'order 3 without a payment', level: 'ERROR', timestampMs: undefined }),
            ];

            [
                { regex: 'order \\d' },
                { regex: 'payment', text: 'order', level: 'ERROR' },
                { text: 'REFUND' },
                { minLevel: 'ERROR' },
                { since: '2025-05-27T09:00:00Z', regex: '^Payment' },
                {},
            ].forEach((options) => {
                const filter = createEntryFilter(options, NOW);
                assert.deepStrictEqual(filter.matchesAll(entries), entries.map((candidate) => filter.matches(candidate)), JSON.stringify(options));
            });
        });

        test('does not run the regex for entries that other filters already rejected', () => {
            const filter = createEntryFilter({ level: 'DEBUG', regex: '.*.*.*.*.*.*.*.*.*Z' }, NOW);
            assert.deepStrictEqual(filter.matchesAll([entry({ message: 'a'.repeat(60) })]), [false]);
        });

        test('a normal regex is cheap enough for a long scan', () => {
            const filter = createEntryFilter({ regex: 'order \\d+$' }, NOW);
            const batch = Array.from({ length: 64 }, (_, index) => entry({ message: `Payment failed for order ${index}` }));
            const started = Date.now();

            for (let round = 0; round < 1000; round++) {
                filter.matchesAll(batch);
            }

            assert.ok(Date.now() - started < 3000, `took ${Date.now() - started} ms`);
        });
    });
});
