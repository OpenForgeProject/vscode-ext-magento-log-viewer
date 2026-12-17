/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as assert from 'assert';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { getIconForReport, isApiReport, parseReportTitle } from '../helpers/reports';

suite('Report Detection Test Suite', () => {
    suite('isApiReport', () => {
        test('detects reports in an api folder with POSIX separators', () => {
            assert.strictEqual(isApiReport('/var/www/magento/var/report/api/1001'), true);
        });

        test('detects reports in an api folder with Windows separators', () => {
            assert.strictEqual(isApiReport('C:\\xampp\\htdocs\\magento\\var\\report\\api\\1001'), true);
        });

        test('does not treat other reports as api reports', () => {
            assert.strictEqual(isApiReport('/var/www/magento/var/report/1001'), false);
            assert.strictEqual(isApiReport('/var/www/api-shop/var/report/1001'), false);
            assert.strictEqual(isApiReport('C:\\magento\\var\\report\\1001'), false);
        });

        test('does not treat a file named api as an api report', () => {
            assert.strictEqual(isApiReport('/var/www/magento/var/report/api'), false);
        });
    });

    suite('report files', () => {
        let reportDir: string;
        let apiReport: string;

        setup(() => {
            reportDir = fs.mkdtempSync(path.join(os.tmpdir(), 'magento-report-detection-'));
            fs.mkdirSync(path.join(reportDir, 'api'));
            apiReport = path.join(reportDir, 'api', '1001');
            fs.writeFileSync(apiReport, JSON.stringify('Service unavailable'));
        });

        teardown(() => {
            fs.rmSync(reportDir, { recursive: true, force: true });
        });

        test('titles an api report with its folder name', () => {
            assert.strictEqual(parseReportTitle(apiReport), 'Api: Service unavailable');
        });

        test('shows a warning icon for an api report', () => {
            assert.strictEqual(getIconForReport(apiReport).id, 'warning');
        });
    });
});
