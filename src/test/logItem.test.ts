/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as assert from 'assert';
import * as vscode from 'vscode';
import { LogItem } from '../logItem';
import { groupLogEntries } from '../providers/logGrouping';

suite('LogItem Test Suite', () => {
    const entryWithNumberInParentheses =
        '[2025-05-27T19:42:17.646000+00:00] main.ERROR: Gateway answered with HTTP status (500) after (3) retries';

    test('keeps parenthesized numbers of the label untouched', () => {
        const item = new LogItem('Gateway answered with (500)', vscode.TreeItemCollapsibleState.None);

        assert.strictEqual(item.label, 'Gateway answered with (500)');
        assert.strictEqual(item.entryCount, 0);
        assert.strictEqual(item.description, '');
    });

    test('withEntryCount sets the entry count and the description', () => {
        const item = new LogItem('ERROR', vscode.TreeItemCollapsibleState.Collapsed).withEntryCount(7);

        assert.strictEqual(item.label, 'ERROR');
        assert.strictEqual(item.entryCount, 7);
        assert.strictEqual(item.description, '(7)');
    });

    test('withEntryCount shows no description for an empty count', () => {
        const item = new LogItem('system.log', vscode.TreeItemCollapsibleState.None).withEntryCount(0);

        assert.strictEqual(item.entryCount, 0);
        assert.strictEqual(item.description, '');
    });

    test('grouped log entries show their original text and carry the entry count', () => {
        const [levelGroup] = groupLogEntries(false, () => true, [entryWithNumberInParentheses], '/var/www/var/log/system.log');
        const [entryItem] = levelGroup.children ?? [];

        assert.strictEqual(levelGroup.label, 'ERROR');
        assert.strictEqual(levelGroup.entryCount, 1);
        assert.ok(entryItem.label.includes('HTTP status (500) after (3) retries'));
        assert.strictEqual(entryItem.entryCount, 0);
    });

    test('topic groups carry the entry count of their entries', () => {
        const lines = [
            '[2025-05-27T19:42:17.646000+00:00] main.INFO: Broken reference: the first element is missing',
            '[2025-05-27T19:42:18.646000+00:00] main.INFO: Broken reference: the second element is missing',
        ];

        const [levelGroup] = groupLogEntries(true, () => true, lines, '/var/www/var/log/debug.log');
        const [topicGroup] = levelGroup.children ?? [];

        assert.strictEqual(levelGroup.entryCount, 2);
        assert.strictEqual(topicGroup.label, 'Broken reference');
        assert.strictEqual(topicGroup.entryCount, 2);
    });
});
