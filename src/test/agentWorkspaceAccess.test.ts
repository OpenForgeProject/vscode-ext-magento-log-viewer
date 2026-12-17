/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as assert from 'assert';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { AgentToolError } from '../agent/errors';
import { LogWorkspace } from '../agent/workspaceAccess';

suite('Agent Workspace Access Test Suite', () => {
    let sandbox: string;
    let magentoRoot: string;
    let outsideFile: string;
    let workspace: LogWorkspace;

    const logDir = () => path.join(magentoRoot, 'var', 'log');
    const reportDir = () => path.join(magentoRoot, 'var', 'report');
    const canSymlink = process.platform !== 'win32';

    const rejectsWith = async (action: Promise<unknown>, pattern: RegExp) =>
        assert.rejects(action, (error: unknown) => error instanceof AgentToolError && pattern.test(error.message));

    setup(() => {
        sandbox = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'magento-agent-access-')));
        magentoRoot = path.join(sandbox, 'shop');
        fs.mkdirSync(logDir(), { recursive: true });
        fs.mkdirSync(path.join(reportDir(), 'api'), { recursive: true });
        outsideFile = path.join(sandbox, 'secret.txt');
        fs.writeFileSync(outsideFile, 'secret');
        fs.writeFileSync(path.join(logDir(), 'system.log'), 'system');
        fs.writeFileSync(path.join(logDir(), 'debug.log'), 'debug');
        fs.writeFileSync(path.join(logDir(), '.hidden.log'), 'hidden');
        fs.mkdirSync(path.join(logDir(), 'archive'));
        fs.writeFileSync(path.join(reportDir(), '1001'), '{}');
        fs.writeFileSync(path.join(reportDir(), 'api', '1002'), '{}');
        workspace = new LogWorkspace(magentoRoot);
    });

    teardown(() => {
        fs.rmSync(sandbox, { recursive: true, force: true });
    });

    suite('resolveLogFile', () => {
        test('resolves a plain log file name', async () => {
            assert.strictEqual(await workspace.resolveLogFile('system.log'), path.join(logDir(), 'system.log'));
        });

        const invalidNames: Array<[string, string]> = [
            ['a parent directory', '../secret.txt'],
            ['a parent directory with backslashes', '..\\secret.txt'],
            ['an absolute POSIX path', '/etc/passwd'],
            ['an absolute Windows path', 'C:\\Windows\\win.ini'],
            ['a UNC path', '\\\\server\\share\\x.log'],
            ['a nested path', 'archive/old.log'],
            ['an empty name', ''],
            ['a blank name', '   '],
            ['a name with a NUL character', 'system.log\0.txt'],
            ['a hidden file', '.hidden.log'],
            ['an alternate data stream', 'system.log:stream'],
            ['a dot', '.'],
            ['an overlong name', 'x'.repeat(300)],
        ];

        invalidNames.forEach(([description, name]) => {
            test(`rejects ${description}`, async () => {
                await rejectsWith(workspace.resolveLogFile(name), /^Invalid log file name/);
            });
        });

        test('rejects a value that is not a string', async () => {
            await rejectsWith(workspace.resolveLogFile(42 as unknown as string), /^Invalid log file name/);
        });

        test('names the available log files when the file does not exist', async () => {
            await rejectsWith(
                workspace.resolveLogFile('missing.log'),
                /"missing\.log" does not exist.*Available log files: (system\.log, debug\.log|debug\.log, system\.log)\./,
            );
        });

        test('rejects a directory', async () => {
            await rejectsWith(workspace.resolveLogFile('archive'), /not a regular file/);
        });

        test('reports a missing log directory', async () => {
            await rejectsWith(new LogWorkspace(path.join(sandbox, 'nowhere')).resolveLogFile('system.log'), /var\/log does not exist/);
        });

        test('rejects a link that leads out of the log directory', async function () {
            if (!canSymlink) {
                this.skip();
            }
            fs.symlinkSync(outsideFile, path.join(logDir(), 'leak.log'));

            await rejectsWith(workspace.resolveLogFile('leak.log'), /not inside var\/log/);
        });

    });

    suite('directories that lead out of the project', () => {
        let shared: string;
        let linkedRoot: string;

        setup(function () {
            if (!canSymlink) {
                this.skip();
            }
            shared = path.join(sandbox, 'shared-logs');
            fs.mkdirSync(shared);
            fs.writeFileSync(path.join(shared, 'system.log'), 'shared');
            linkedRoot = path.join(sandbox, 'linked-shop');
            fs.mkdirSync(path.join(linkedRoot, 'var'), { recursive: true });
            fs.symlinkSync(shared, path.join(linkedRoot, 'var', 'log'));
        });

        test('refuses a log directory that is a link out of the project and names the setting to allow it', async () => {
            const linked = new LogWorkspace(linkedRoot);

            await rejectsWith(linked.resolveLogFile('system.log'), /var\/log is a link to .*shared-logs.*allowedLinkTargets/);
            await rejectsWith(linked.listLogFiles(), /allowedLinkTargets/);
        });

        test('follows the link once the user allowed exactly that target', async () => {
            const linked = new LogWorkspace(linkedRoot, { allowedTargets: [shared] });

            assert.strictEqual(await linked.resolveLogFile('system.log'), path.join(shared, 'system.log'));
            assert.deepStrictEqual((await linked.listLogFiles()).map(file => file.name), ['system.log']);
        });

        test('an allowed target does not allow any other directory', async () => {
            const linked = new LogWorkspace(linkedRoot, { allowedTargets: [path.join(sandbox, 'somewhere-else'), sandbox] });
            await rejectsWith(linked.resolveLogFile('system.log'), /allowedLinkTargets/);
        });

        test('refuses a report directory that is a link, for reading and listing', async () => {
            const secrets = path.join(sandbox, 'secrets');
            fs.mkdirSync(secrets);
            fs.writeFileSync(path.join(secrets, 'hosts'), '127.0.0.1 localhost');
            fs.symlinkSync(secrets, path.join(linkedRoot, 'var', 'report'));
            const linked = new LogWorkspace(linkedRoot);

            await rejectsWith(linked.resolveReportFile('hosts'), /var\/report is a link to .*secrets/);
            await rejectsWith(linked.listReportFiles(10), /var\/report is a link/);
        });

        test('refuses a var directory that is a link, because both directories lead out', async () => {
            const realVar = path.join(sandbox, 'real-var');
            fs.mkdirSync(path.join(realVar, 'log'), { recursive: true });
            fs.writeFileSync(path.join(realVar, 'log', 'system.log'), 'x');
            const root = path.join(sandbox, 'var-linked-shop');
            fs.mkdirSync(root);
            fs.symlinkSync(realVar, path.join(root, 'var'));

            await rejectsWith(new LogWorkspace(root).resolveLogFile('system.log'), /allowedLinkTargets/);
        });

        test('does not mistake a Magento root that is itself reached through a link for a redirect', async () => {
            const aliasOfShop = path.join(sandbox, 'shop-alias');
            fs.symlinkSync(magentoRoot, aliasOfShop);

            assert.strictEqual(
                await new LogWorkspace(aliasOfShop).resolveLogFile('system.log'),
                path.join(logDir(), 'system.log'),
            );
        });
    });

    suite('resolveReportFile', () => {
        test('resolves a report in a subfolder', async () => {
            assert.strictEqual(await workspace.resolveReportFile('api/1002'), path.join(reportDir(), 'api', '1002'));
        });

        test('accepts Windows separators', async () => {
            assert.strictEqual(await workspace.resolveReportFile('api\\1002'), path.join(reportDir(), 'api', '1002'));
        });

        test('rejects a path that leaves the report directory', async () => {
            await rejectsWith(workspace.resolveReportFile('../log/system.log'), /^Invalid report path/);
        });

        test('rejects an absolute path', async () => {
            await rejectsWith(workspace.resolveReportFile(outsideFile), /^Invalid report path/);
        });

        test('rejects a path that is nested too deeply', async () => {
            await rejectsWith(workspace.resolveReportFile('a/b/c/d/e/f/g'), /^Invalid report path/);
        });

        test('rejects a folder', async () => {
            await rejectsWith(workspace.resolveReportFile('api'), /not a regular file/);
        });

        test('rejects a link that leads out of the report directory', async function () {
            if (!canSymlink) {
                this.skip();
            }
            fs.symlinkSync(outsideFile, path.join(reportDir(), 'api', 'leak'));

            await rejectsWith(workspace.resolveReportFile('api/leak'), /not inside var\/report/);
        });

        test('rejects a folder link that leads out of the report directory', async function () {
            if (!canSymlink) {
                this.skip();
            }
            fs.symlinkSync(sandbox, path.join(reportDir(), 'escape'));

            await rejectsWith(workspace.resolveReportFile('escape/secret.txt'), /not inside var\/report/);
        });
    });

    suite('listing', () => {
        test('lists only visible regular log files, newest first', async () => {
            const older = new Date(Date.now() - 60000);
            fs.utimesSync(path.join(logDir(), 'debug.log'), older, older);

            const files = await workspace.listLogFiles();

            assert.deepStrictEqual(files.map(file => file.name), ['system.log', 'debug.log']);
            assert.strictEqual(files[0].sizeBytes, 'system'.length);
        });

        test('does not list links in the log directory', async function () {
            if (!canSymlink) {
                this.skip();
            }
            fs.symlinkSync(outsideFile, path.join(logDir(), 'leak.log'));

            const names = (await workspace.listLogFiles()).map(file => file.name);

            assert.ok(!names.includes('leak.log'));
        });

        test('lists no log files for a project without a log directory', async () => {
            assert.deepStrictEqual(await new LogWorkspace(path.join(sandbox, 'nowhere')).listLogFiles(), []);
        });

        test('lists reports recursively with relative POSIX paths', async () => {
            const { files, truncated } = await workspace.listReportFiles(100);

            assert.deepStrictEqual(files.map(file => file.path).sort(), ['1001', 'api/1002']);
            assert.strictEqual(truncated, false);
        });

        test('marks the report listing as truncated at the file limit', async () => {
            const { files, truncated } = await workspace.listReportFiles(1);

            assert.strictEqual(files.length, 1);
            assert.strictEqual(truncated, true);
        });

        test('keeps the newest reports, whatever order the directory lists them in', async () => {
            const stamp = (relativePath: string, iso: string) =>
                fs.utimesSync(path.join(reportDir(), relativePath), new Date(iso), new Date(iso));
            stamp('1001', '2025-01-01T00:00:00Z');
            stamp('api/1002', '2025-01-01T00:00:00Z');
            for (let index = 0; index < 30; index++) {
                fs.writeFileSync(path.join(reportDir(), `old${index}`), '{}');
                stamp(`old${index}`, '2025-01-01T00:00:00Z');
            }
            fs.writeFileSync(path.join(reportDir(), 'api', 'newest'), '{}');
            stamp('api/newest', '2025-06-01T00:00:00Z');
            fs.writeFileSync(path.join(reportDir(), 'second'), '{}');
            stamp('second', '2025-05-01T00:00:00Z');

            const { files, truncated } = await workspace.listReportFiles(2);

            assert.deepStrictEqual(files.map(file => file.path), ['api/newest', 'second']);
            assert.strictEqual(truncated, true);
        });

        test('keeps the newest log files when there are more than the listing limit', async () => {
            for (let index = 0; index < 520; index++) {
                const name = path.join(logDir(), `rotated-${index}.log`);
                fs.writeFileSync(name, 'x');
                const time = new Date(Date.UTC(2020, 0, 1) + index * 1000);
                fs.utimesSync(name, time, time);
            }
            const live = new Date(Date.UTC(2030, 0, 1));
            fs.utimesSync(path.join(logDir(), 'system.log'), live, live);

            const names = (await workspace.listLogFiles()).map(file => file.name);

            assert.strictEqual(names.length, 500);
            assert.strictEqual(names[0], 'system.log');
            assert.ok(names.includes('rotated-519.log'));
            assert.ok(!names.includes('rotated-0.log'));
        });

        test('does not list files and folders whose names contain control or direction characters', async function () {
            if (process.platform === 'win32') {
                this.skip();
            }
            for (const name of ['new\nline.log', 'esc\u001b[2J.log', 'evil\u202Egnp.log']) {
                fs.writeFileSync(path.join(logDir(), name), 'x');
                fs.writeFileSync(path.join(reportDir(), name), '{}');
            }
            fs.mkdirSync(path.join(reportDir(), 'folder\u202Ename'));
            fs.writeFileSync(path.join(reportDir(), 'folder\u202Ename', '5'), '{}');

            const logs = (await workspace.listLogFiles()).map(file => file.name).sort();
            const reports = (await workspace.listReportFiles(100)).files.map(file => file.path).sort();

            assert.deepStrictEqual(logs, ['debug.log', 'system.log']);
            assert.deepStrictEqual(reports, ['1001', 'api/1002']);
        });

        test('does not follow folder links while listing reports', async function () {
            if (!canSymlink) {
                this.skip();
            }
            fs.symlinkSync(sandbox, path.join(reportDir(), 'escape'));

            const { files } = await workspace.listReportFiles(100);

            assert.ok(files.every(file => !file.path.startsWith('escape')));
        });
    });
});
