/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as assert from 'assert';
import { isErrorLevel } from '../helpers/logEntry';
import { LogTailingController, LogTailingDelegate } from '../providers/logTailing';

suite('Error Notification Test Suite', () => {
    const logPath = '/var/www/magento/var/log/system.log';
    const entry = (level: string, message: string) =>
        `[2025-05-27T19:42:17.646000+00:00] main.${level}: ${message}`;

    let notifications: Array<{ fileName: string; count: number }>;
    let refreshedFiles: Array<string | undefined>;
    let delegate: LogTailingDelegate;

    setup(() => {
        notifications = [];
        refreshedFiles = [];
        delegate = {
            matchesSearchTerm: () => true,
            checkAlertPatterns: () => undefined,
            notifyNewErrors: (fileName, count) => notifications.push({ fileName, count }),
            refresh: (filePath) => refreshedFiles.push(filePath),
        };
    });

    suite('isErrorLevel', () => {
        test('accepts ERROR and more severe levels in any case', () => {
            ['ERROR', 'critical', 'Alert', 'EMERGENCY'].forEach(level => {
                assert.strictEqual(isErrorLevel(level), true, level);
            });
        });

        test('rejects less severe levels', () => {
            ['DEBUG', 'INFO', 'NOTICE', 'WARNING', 'WARN', 'PHP'].forEach(level => {
                assert.strictEqual(isErrorLevel(level), false, level);
            });
        });
    });

    suite('LogTailingController', () => {
        test('does not report entries that only mention an error in their message', async () => {
            const controller = new LogTailingController(delegate);

            await controller.appendNewEntries(logPath, [
                entry('INFO', 'Retried after a temporary error'),
                entry('DEBUG', 'critical section entered'),
            ], 0);

            assert.deepStrictEqual(notifications, []);
        });

        test('counts every entry of error level once', async () => {
            const controller = new LogTailingController(delegate);

            await controller.appendNewEntries(logPath, [
                entry('ERROR', 'Payment failed'),
                '#0 /var/www/magento/vendor/foo.php:12',
                entry('CRITICAL', 'Database connection lost'),
                entry('INFO', 'Request finished'),
            ], 0);

            assert.deepStrictEqual(notifications, [{ fileName: 'system.log', count: 2 }]);
        });

        test('reports errors that do not match the active search', async () => {
            delegate.matchesSearchTerm = () => false;
            const controller = new LogTailingController(delegate);

            await controller.appendNewEntries(logPath, [entry('ERROR', 'Payment failed')], 0);

            assert.deepStrictEqual(notifications, [{ fileName: 'system.log', count: 1 }]);
            assert.deepStrictEqual(refreshedFiles, []);
        });

        test('refreshes the tree for new entries that match the search', async () => {
            const controller = new LogTailingController(delegate);

            await controller.appendNewEntries(logPath, [entry('INFO', 'Request finished')], 0);

            assert.deepStrictEqual(refreshedFiles, [logPath]);
        });
    });
});
