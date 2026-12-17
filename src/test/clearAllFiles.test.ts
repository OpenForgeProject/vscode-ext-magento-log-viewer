/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as assert from 'assert';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { clearAllLogFiles, clearAllReportFiles } from '../helpers';
import { LogViewerProvider, ReportViewerProvider } from '../logViewer';
import { stubWarningMessages, WarningMessageStub } from './support/windowStub';

suite('Clear All Files Test Suite', () => {
    let magentoRoot: string;
    let logDir: string;
    let reportDir: string;
    let warnings: WarningMessageStub;
    let refreshes: number;

    const provider = () => ({ refresh: () => refreshes++ });
    const logProvider = () => provider() as unknown as LogViewerProvider;
    const reportProvider = () => provider() as unknown as ReportViewerProvider;
    const write = (...segments: string[]) => fs.writeFileSync(path.join(magentoRoot, ...segments), 'content');
    const exists = (...segments: string[]) => fs.existsSync(path.join(magentoRoot, ...segments));

    setup(() => {
        magentoRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'magento-clear-all-'));
        logDir = path.join(magentoRoot, 'var', 'log');
        reportDir = path.join(magentoRoot, 'var', 'report');
        fs.mkdirSync(logDir, { recursive: true });
        fs.mkdirSync(path.join(reportDir, 'api'), { recursive: true });
        refreshes = 0;
        warnings = stubWarningMessages('Yes');
    });

    teardown(() => {
        warnings.restore();
        fs.chmodSync(logDir, 0o755);
        fs.rmSync(magentoRoot, { recursive: true, force: true });
    });

    test('deletes all log files and keeps subfolders when the user confirms', async () => {
        write('var', 'log', 'system.log');
        write('var', 'log', 'debug.log');
        fs.mkdirSync(path.join(logDir, 'archive'));
        write('var', 'log', 'archive', 'old.log');

        await clearAllLogFiles(logProvider(), magentoRoot);

        assert.strictEqual(exists('var', 'log', 'system.log'), false);
        assert.strictEqual(exists('var', 'log', 'debug.log'), false);
        assert.strictEqual(exists('var', 'log', 'archive', 'old.log'), true);
        assert.strictEqual(refreshes, 1);
    });

    test('deletes nested report files and removes the emptied folders', async () => {
        write('var', 'report', '1001');
        write('var', 'report', 'api', '1002');

        await clearAllReportFiles(reportProvider(), magentoRoot);

        assert.strictEqual(exists('var', 'report', '1001'), false);
        assert.strictEqual(exists('var', 'report', 'api'), false);
        assert.strictEqual(exists('var', 'report'), true);
        assert.strictEqual(refreshes, 1);
    });

    test('deletes nothing when the user does not confirm', async () => {
        warnings.restore();
        warnings = stubWarningMessages('No');
        write('var', 'log', 'system.log');

        await clearAllLogFiles(logProvider(), magentoRoot);

        assert.strictEqual(exists('var', 'log', 'system.log'), true);
        assert.strictEqual(refreshes, 0);
    });

    test('reports the files it could not delete instead of claiming success', async function () {
        if (process.platform === 'win32' || process.getuid?.() === 0) {
            this.skip();
        }
        write('var', 'log', 'system.log');
        fs.chmodSync(logDir, 0o555);

        await clearAllLogFiles(logProvider(), magentoRoot);

        assert.strictEqual(exists('var', 'log', 'system.log'), true);
        assert.strictEqual(refreshes, 1);
        assert.ok(
            warnings.messages.some(message => /Deleted 0 log file\(s\), but 1 could not be deleted: system\.log/.test(message)),
            `Unexpected messages: ${JSON.stringify(warnings.messages)}`,
        );
    });
});
