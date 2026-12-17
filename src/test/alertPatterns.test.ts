/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as assert from 'assert';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import * as vscode from 'vscode';
import { LogNotificationController } from '../providers/logNotifications';
import { stubWarningMessages, WarningMessageStub } from './support/windowStub';

suite('Alert Pattern Test Suite', function () {
    this.timeout(10000);

    let magentoRoot: string;
    let logPath: string;
    let controller: LogNotificationController;
    let warnings: WarningMessageStub;

    const setAlertPatterns = (patterns: string[] | undefined) =>
        vscode.workspace
            .getConfiguration('magentoLogViewer')
            .update('tailingAlertPatterns', patterns, vscode.ConfigurationTarget.Global);

    const alertsFor = (pattern: string) =>
        warnings.messages.filter(message => message.includes(`"${pattern}"`));

    setup(async () => {
        magentoRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'magento-alerts-'));
        logPath = path.join(magentoRoot, 'var', 'log');
        fs.mkdirSync(logPath, { recursive: true });
        warnings = stubWarningMessages();
        controller = new LogNotificationController(magentoRoot);
        await setAlertPatterns(['boom']);
    });

    teardown(async () => {
        warnings.restore();
        await setAlertPatterns(undefined);
        fs.rmSync(magentoRoot, { recursive: true, force: true });
    });

    test('alerts for lines written after startup, already on the first change', async () => {
        const systemLog = path.join(logPath, 'system.log');
        fs.writeFileSync(systemLog, 'old line\n');
        await controller.seedFilePositions();

        fs.appendFileSync(systemLog, 'boom happened\n');
        await controller.checkFileForAlerts(systemLog);

        assert.strictEqual(alertsFor('boom').length, 1);
    });

    test('does not alert for lines that already existed at startup', async () => {
        const systemLog = path.join(logPath, 'system.log');
        fs.writeFileSync(systemLog, 'boom before startup\n');
        await controller.seedFilePositions();

        fs.appendFileSync(systemLog, 'all good\n');
        await controller.checkFileForAlerts(systemLog);

        assert.deepStrictEqual(alertsFor('boom'), []);
    });

    test('alerts for the content of a newly created log file', async () => {
        await controller.seedFilePositions();
        const exceptionLog = path.join(logPath, 'exception.log');

        fs.writeFileSync(exceptionLog, 'boom in a new file\n');
        await controller.checkNewFileForAlerts(exceptionLog);

        assert.strictEqual(alertsFor('boom').length, 1);
    });

    test('alerts for lines written after a file was truncated', async () => {
        const systemLog = path.join(logPath, 'system.log');
        fs.writeFileSync(systemLog, 'a long line that is written before the rotation happens\n');
        await controller.seedFilePositions();

        fs.writeFileSync(systemLog, 'boom\n');
        await controller.checkFileForAlerts(systemLog);

        assert.strictEqual(alertsFor('boom').length, 1);
    });

    test('does not report old lines when patterns are configured later', async () => {
        await setAlertPatterns(undefined);
        const systemLog = path.join(logPath, 'system.log');
        fs.writeFileSync(systemLog, 'start\n');
        await controller.seedFilePositions();

        fs.appendFileSync(systemLog, 'boom while no pattern was configured\n');
        await controller.checkFileForAlerts(systemLog);
        await setAlertPatterns(['boom']);
        fs.appendFileSync(systemLog, 'nothing special\n');
        await controller.checkFileForAlerts(systemLog);

        assert.deepStrictEqual(alertsFor('boom'), []);
    });

    test('scans only the end of a very large new log file', async () => {
        await setAlertPatterns(['headmark', 'tailmark']);
        const largeLog = path.join(logPath, 'large.log');
        const filler = `${'x'.repeat(99)}\n`.repeat(30000);
        fs.writeFileSync(largeLog, `headmark\n${filler}tailmark\n`);

        await controller.checkNewFileForAlerts(largeLog);

        assert.deepStrictEqual(alertsFor('headmark'), []);
        assert.strictEqual(alertsFor('tailmark').length, 1);
    });

    test('does not scan a rotated archive from its beginning', async () => {
        const archive = path.join(logPath, 'system.log.1');
        fs.writeFileSync(archive, 'boom from last week\n');

        await controller.checkNewFileForAlerts(archive);

        assert.deepStrictEqual(alertsFor('boom'), []);
    });

    test('checks overlapping changes one after another without reading lines twice', async () => {
        const systemLog = path.join(logPath, 'system.log');
        fs.writeFileSync(systemLog, 'start\n');
        await controller.seedFilePositions();
        const checkedLines: string[] = [];
        const checkAlertPatterns = controller.checkAlertPatterns.bind(controller);
        controller.checkAlertPatterns = (fileName, lines) => {
            checkedLines.push(...lines);
            checkAlertPatterns(fileName, lines);
        };

        fs.appendFileSync(systemLog, 'boom once\n');
        await Promise.all([
            controller.checkFileForAlerts(systemLog),
            controller.checkFileForAlerts(systemLog),
            controller.checkFileForAlerts(systemLog),
        ]);

        assert.deepStrictEqual(checkedLines, ['boom once']);
    });

    test('treats a file as new again after it was forgotten and recreated', async () => {
        const systemLog = path.join(logPath, 'system.log');
        fs.writeFileSync(systemLog, 'old content that is quite long\n');
        await controller.seedFilePositions();

        controller.forgetFile(systemLog);
        fs.writeFileSync(systemLog, 'boom\n');
        await controller.checkNewFileForAlerts(systemLog);

        assert.strictEqual(alertsFor('boom').length, 1);
    });
});
