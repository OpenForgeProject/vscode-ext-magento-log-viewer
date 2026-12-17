/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as assert from 'assert';
import * as fs from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';
import { describeFilter } from '../agent/describeFilter';
import { LogEntry } from '../agent/entryReader';
import { AgentToolError } from '../agent/errors';
import { prepareExcerpt } from '../agent/excerpt';
import { parseFilterInput } from '../agent/filterInput';
import { createEntryFilter } from '../agent/filters';
import { scanNewestFirst, SelectedLogFile } from '../agent/logScan';
import { MessageGroups, normalizeMessage } from '../agent/messageGrouping';
import { ScanBudget, ScanLimits } from '../agent/scanBudget';
import { selectLogFiles } from '../agent/selectLogFiles';
import { LogWorkspace } from '../agent/workspaceAccess';
import { createMagentoRoot, neverCancelled, removeDirectory } from './support/agentEnvironment';
import { buildLog } from './support/logFixtures';

suite('Agent Log Scanning Test Suite', () => {
    const NOW = Date.parse('2025-05-27T12:00:00Z');
    let root: string;

    setup(() => {
        root = createMagentoRoot('agent-scan-');
    });

    teardown(() => removeDirectory(root));

    const writeLog = (name: string, content: string, modified?: string): SelectedLogFile => {
        const filePath = path.join(root, 'var', 'log', name);
        fs.writeFileSync(filePath, content);
        if (modified) {
            fs.utimesSync(filePath, new Date(modified), new Date(modified));
        }
        return { name, path: filePath };
    };

    const entries = (count: number) =>
        Array.from({ length: count }, (_, index) => ({ level: 'ERROR', message: `failure ${index}` }));

    const limits = (overrides: Partial<ScanLimits> = {}): ScanLimits => ({
        maxEntriesPerFile: 1000,
        maxEntriesTotal: 1000,
        timeBudgetMs: 5000,
        ...overrides,
    });

    suite('scan budget', () => {
        test('stops at the entry limits of a file and in total, and starts over per file', () => {
            const budget = new ScanBudget(() => 0, limits({ maxEntriesPerFile: 2, maxEntriesTotal: 3 }));
            assert.deepStrictEqual([budget.take(), budget.take(), budget.take()], [true, true, false]);
            budget.startFile();
            assert.deepStrictEqual([budget.take(), budget.take()], [true, false]);
            assert.strictEqual(budget.entriesScanned, 3);
        });

        test('stops when the time budget is used up', () => {
            let clock = 1000;
            const budget = new ScanBudget(() => clock, limits({ timeBudgetMs: 50 }));
            assert.strictEqual(budget.take(), true);
            clock = 1050;
            assert.strictEqual(budget.take(), true);
            clock = 1051;
            assert.strictEqual(budget.take(), false);
        });
    });

    suite('scanNewestFirst', () => {
        const scan = async (
            file: SelectedLogFile,
            options: Parameters<typeof createEntryFilter>[0],
            budgetLimits = limits(),
            token = neverCancelled(),
        ) => {
            const seen: LogEntry[] = [];
            const budget = new ScanBudget(() => NOW, budgetLimits);
            const end = await scanNewestFirst(file, createEntryFilter(options, NOW), budget, token, (entry) => {
                seen.push(entry);
                return true;
            });
            return { end, seen, budget };
        };

        test('visits matching entries newest first', async () => {
            const file = writeLog('system.log', buildLog(entries(5)));
            const { end, seen } = await scan(file, {});
            assert.strictEqual(end, 'complete');
            assert.deepStrictEqual(seen.map((entry) => entry.message.split(' ')[1]), ['4', '3', '2', '1', '0']);
        });

        test('does not read entries older than the start of the time range', async () => {
            const file = writeLog('system.log', buildLog(entries(10), '2025-05-27T09:00:00Z'));
            const { end, seen, budget } = await scan(file, { since: '2025-05-27T09:07:00Z' });
            assert.strictEqual(end, 'complete');
            assert.strictEqual(seen.length, 3);
            assert.strictEqual(budget.entriesScanned, 4);
        });

        test('stops when the visitor says so', async () => {
            const file = writeLog('system.log', buildLog(entries(5)));
            const budget = new ScanBudget(() => NOW, limits());
            const taken: string[] = [];
            const end = await scanNewestFirst(file, createEntryFilter({}, NOW), budget, neverCancelled(), (entry) => {
                taken.push(entry.message);
                return taken.length < 2;
            });
            assert.strictEqual(end, 'stopped');
            assert.strictEqual(taken.length, 2);
        });

        test('reports "limit" when the budget ends before the file does', async () => {
            const file = writeLog('system.log', buildLog(entries(10)));
            const { end, seen } = await scan(file, {}, limits({ maxEntriesPerFile: 4 }));
            assert.strictEqual(end, 'limit');
            assert.strictEqual(seen.length, 4);
        });

        test('counts entries that do not match against the budget', async () => {
            const file = writeLog('system.log', buildLog([{ level: 'ERROR', message: 'old' }, ...Array.from({ length: 9 }, () => ({ level: 'INFO', message: 'noise' }))]));
            const { end, seen } = await scan(file, { level: 'ERROR' }, limits({ maxEntriesPerFile: 5 }));
            assert.strictEqual(end, 'limit');
            assert.strictEqual(seen.length, 0);
        });

        test('throws a cancellation error when the token is cancelled', async () => {
            const file = writeLog('system.log', buildLog(entries(5)));
            const source = new vscode.CancellationTokenSource();
            source.cancel();
            await assert.rejects(scan(file, {}, limits(), source.token), vscode.CancellationError);
        });

        test('visits matches in order across batches and stops in the middle of one', async () => {
            const file = writeLog('system.log', buildLog(Array.from({ length: 300 }, (_, index) => ({ level: 'ERROR', message: `${index % 3 === 0 ? 'wanted' : 'other'} ${index}` }))));
            const budget = new ScanBudget(() => NOW, limits());
            const seen: number[] = [];

            const end = await scanNewestFirst(file, createEntryFilter({ text: 'wanted' }, NOW), budget, neverCancelled(), (entry) => {
                seen.push(Number(entry.message.split(' ')[1]));
                return seen.length < 70;
            });

            assert.strictEqual(end, 'stopped');
            assert.deepStrictEqual(seen, Array.from({ length: 70 }, (_, position) => 297 - position * 3));
        });

        test('hands the entries of a last, partly filled batch to the visitor before it reports the end', async () => {
            const file = writeLog('system.log', buildLog(entries(70)));

            const complete = await scan(file, {});
            const limited = await scan(file, {}, limits({ maxEntriesPerFile: 66 }));

            assert.deepStrictEqual([complete.end, complete.seen.length], ['complete', 70]);
            assert.deepStrictEqual([limited.end, limited.seen.length], ['limit', 66]);
        });

        test('stops reading a file that has no entries when the time budget is used up', async () => {
            const file = writeLog('system.log', 'plain line without a timestamp\n'.repeat(100000));
            let clock = 0;
            const budget = new ScanBudget(() => (clock += 1000), limits({ timeBudgetMs: 2500 }));

            const end = await scanNewestFirst(file, createEntryFilter({}, NOW), budget, neverCancelled(), () => true);

            assert.strictEqual(end, 'limit');
            assert.ok(clock < 10000, `the clock was asked ${clock / 1000} times`);

            const unlimited = new ScanBudget(() => NOW, limits());
            assert.strictEqual(await scanNewestFirst(file, createEntryFilter({}, NOW), unlimited, neverCancelled(), () => true), 'complete');
        });
    });

    suite('selectLogFiles', () => {
        const workspace = () => new LogWorkspace(root);

        test('without a request it picks the newest readable files and skips archives and empty files', async () => {
            writeLog('old.log', buildLog(entries(1)), '2025-05-01T00:00:00Z');
            writeLog('new.log', buildLog(entries(1)), '2025-05-27T00:00:00Z');
            writeLog('new.log.gz', 'binary', '2025-05-28T00:00:00Z');
            writeLog('empty.log', '', '2025-05-29T00:00:00Z');

            const selected = await selectLogFiles(workspace(), undefined, 10);

            assert.deepStrictEqual(selected.map((file) => file.name), ['new.log', 'old.log']);
            assert.ok(selected.every((file) => path.isAbsolute(file.path)));
        });

        test('limits the number of files', async () => {
            ['a', 'b', 'c'].forEach((name, index) => writeLog(`${name}.log`, buildLog(entries(1)), `2025-05-0${index + 1}T00:00:00Z`));
            assert.deepStrictEqual((await selectLogFiles(workspace(), undefined, 2)).map((file) => file.name), ['c.log', 'b.log']);
        });

        test('resolves a requested file and accepts the var/log prefix', async () => {
            writeLog('system.log', buildLog(entries(1)));
            for (const requested of ['system.log', ' system.log ', 'var/log/system.log', './var/log/system.log']) {
                const [file] = await selectLogFiles(workspace(), requested, 5);
                assert.strictEqual(file.name, 'system.log', requested);
            }
        });

        test('refuses archives, traversal and unknown files with a hint for the model', async () => {
            writeLog('system.log', buildLog(entries(1)));
            await assert.rejects(selectLogFiles(workspace(), 'system.log.gz', 5), /compressed archive/);
            await assert.rejects(selectLogFiles(workspace(), '../../etc/passwd', 5), AgentToolError);
            await assert.rejects(selectLogFiles(workspace(), 'missing.log', 5), /Available log files: system\.log/);
        });

        test('explains when there is nothing to read', async () => {
            await assert.rejects(selectLogFiles(workspace(), undefined, 5), /no readable log files/);
        });
    });

    suite('message grouping', () => {
        test('ignores numbers, ids and hashes', () => {
            assert.strictEqual(normalizeMessage('Order 100000042 failed'), 'Order # failed');
            assert.strictEqual(
                normalizeMessage('Quote 3f2b8a10-1c2d-4e5f-8a9b-0c1d2e3f4a5b expired'),
                'Quote <uuid> expired',
            );
            assert.strictEqual(normalizeMessage('Cache key 9f86d081884c7d659a2feaa0c55ad015 missing'), 'Cache key <hex> missing');
            assert.strictEqual(normalizeMessage('a   b\t c'), 'a b c');
        });

        test('keeps different messages apart', () => {
            assert.notStrictEqual(normalizeMessage('Payment failed'), normalizeMessage('Refund failed'));
        });

        test('survives pathological input quickly', () => {
            const started = Date.now();
            ['[] '.repeat(100000), '{}'.repeat(100000), 'a'.repeat(200000), '1'.repeat(200000), ' '.repeat(200000) + 'x'].forEach(
                (text) => normalizeMessage(text),
            );
            assert.ok(Date.now() - started < 1000);
        });

        const entry = (message: string, timestamp: string, level = 'ERROR'): LogEntry => ({
            offset: 0,
            timestamp,
            timestampMs: Date.parse(timestamp),
            channel: 'main',
            level,
            message,
            messageTruncated: false,
            continuation: [],
            droppedContinuationLines: 0,
        });

        test('counts groups, keeps the highest level and the first and last time seen', () => {
            const groups = new MessageGroups();
            groups.add(entry('Order 1 failed', '2025-05-27T10:02:00Z', 'WARNING'), 'a.log');
            groups.add(entry('Order 2 failed', '2025-05-27T10:01:00Z', 'CRITICAL'), 'b.log');
            groups.add(entry('Order 3 failed', '2025-05-27T10:03:00Z', 'ERROR'), 'a.log');

            const [group] = groups.top(5);

            assert.strictEqual(groups.distinctGroups, 1);
            assert.strictEqual(group.count, 3);
            assert.strictEqual(group.level, 'CRITICAL');
            assert.strictEqual(group.firstSeen, '2025-05-27T10:01:00Z');
            assert.strictEqual(group.lastSeen, '2025-05-27T10:03:00Z');
            assert.strictEqual(group.example, 'Order 3 failed');
            assert.deepStrictEqual([...group.files], ['a.log', 'b.log']);
            assert.deepStrictEqual(groups.levelCounts(), { WARNING: 1, CRITICAL: 1, ERROR: 1 });
        });

        test('orders by count, then by recency, and limits the result', () => {
            const groups = new MessageGroups();
            groups.add(entry('rare old', '2025-05-27T08:00:00Z'), 'a.log');
            groups.add(entry('rare new', '2025-05-27T09:00:00Z'), 'a.log');
            groups.add(entry('common', '2025-05-27T07:00:00Z'), 'a.log');
            groups.add(entry('common', '2025-05-27T07:01:00Z'), 'a.log');

            assert.deepStrictEqual(groups.top(10).map((group) => group.key), ['common', 'rare new', 'rare old']);
            assert.strictEqual(groups.top(1).length, 1);
        });

        test('limits the number of distinct groups and counts the rest', () => {
            const groups = new MessageGroups();
            for (let index = 0; index < 2100; index++) {
                groups.add(entry(`unique message number word${String.fromCharCode(97 + (index % 26))}${'x'.repeat(index % 7)} ${'y'.repeat(Math.floor(index / 26))}`, '2025-05-27T07:00:00Z'), 'a.log');
            }
            assert.ok(groups.distinctGroups <= 2000);
            assert.ok(groups.entriesOutsideGroups > 0);
        });
    });

    suite('excerpt', () => {
        test('masks first and then shortens, so a secret is never shown in part', () => {
            const text = `${'x'.repeat(285)} password=hunter2hunter2hunter2 tail`;
            const excerpt = prepareExcerpt(text, true, 300);
            assert.ok(!excerpt.text.includes('hunter2'));
            assert.ok(excerpt.redactions >= 1);
        });

        test('shortens long text and says so', () => {
            const excerpt = prepareExcerpt('a'.repeat(1000), false, 100);
            assert.strictEqual(excerpt.text, `${'a'.repeat(100)}...`);
            assert.strictEqual(excerpt.truncated, true);
        });

        test('leaves short text untouched and strips control characters', () => {
            assert.deepStrictEqual(prepareExcerpt('ok\u001b[31m red\u0007', false, 100), { text: 'ok red', truncated: false, redactions: 0 });
        });

        test('does not mask when masking is off', () => {
            assert.strictEqual(prepareExcerpt('password=hunter2', false, 100).text, 'password=hunter2');
        });
    });

    suite('filter input', () => {
        test('reads the filter parameters and describes them for the user', () => {
            const options = parseFilterInput({ level: 'error', text: 'payment', since: '2h', caseSensitive: true });
            assert.deepStrictEqual(options, {
                level: 'error',
                minLevel: undefined,
                text: 'payment',
                regex: undefined,
                caseSensitive: true,
                since: '2h',
                until: undefined,
            });
            assert.strictEqual(describeFilter(options), 'level ERROR, containing "payment", since "2h"');
            assert.strictEqual(describeFilter({}), 'all levels');
            assert.strictEqual(describeFilter({ minLevel: 'warning', regex: 'a.b' }), 'level WARNING and above, matching the pattern "a.b"');
        });

        test('rejects values of the wrong type and values that are too long', () => {
            assert.throws(() => parseFilterInput({ text: 5 }), AgentToolError);
            assert.throws(() => parseFilterInput({ regex: 'a'.repeat(501) }), AgentToolError);
            assert.throws(() => parseFilterInput({ caseSensitive: 'yes' }), AgentToolError);
        });
    });
});
