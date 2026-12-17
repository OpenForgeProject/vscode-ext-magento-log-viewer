/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as assert from 'assert';
import * as fs from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';
import { ListLogFilesTool } from '../agent/tools/listLogFiles';
import { MAX_RESULT_CHARS } from '../agent/toolResult';
import {
    createMagentoRoot,
    createTestEnvironment,
    invokeToolText,
    plainText,
    removeDirectory,
    TestEnvironment,
} from './support/agentEnvironment';

interface ListedFile {
    name: string;
    size: string;
    sizeBytes: number;
    modified: string;
    readable: boolean;
    entries?: number;
    note?: string;
}

interface Listing {
    directory: string;
    totalFiles: number;
    files: ListedFile[];
    omittedFiles: number;
    hint: string;
}

suite('Agent List Log Files Tool Test Suite', () => {
    let root: string;
    let environment: TestEnvironment;
    let tool: ListLogFilesTool;

    const logPath = (name: string) => path.join(root, 'var', 'log', name);
    const writeLog = (name: string, content: string, modified?: string) => {
        fs.writeFileSync(logPath(name), content);
        if (modified) {
            const time = new Date(modified);
            fs.utimesSync(logPath(name), time, time);
        }
    };
    const entry = (message: string) => `[2025-05-27T10:00:00+00:00] main.ERROR: ${message} [] []\n`;
    const list = async (): Promise<Listing> => JSON.parse(await invokeToolText(tool));

    setup(() => {
        root = createMagentoRoot('agent-list-logs-');
        environment = createTestEnvironment(root);
        tool = new ListLogFilesTool(environment);
    });

    teardown(() => removeDirectory(root));

    test('lists files newest first with size, modification time and entry count', async () => {
        writeLog('old.log', entry('a'), '2025-05-01T00:00:00Z');
        writeLog('system.log', entry('a') + entry('b') + entry('c'), '2025-05-27T09:00:00Z');

        const listing = await list();

        assert.strictEqual(listing.directory, 'var/log');
        assert.strictEqual(listing.totalFiles, 2);
        assert.strictEqual(listing.omittedFiles, 0);
        assert.deepStrictEqual(listing.files.map((file) => file.name), ['system.log', 'old.log']);
        assert.strictEqual(listing.files[0].entries, 3);
        assert.strictEqual(listing.files[1].entries, 1);
        assert.strictEqual(listing.files[0].modified, '2025-05-27T09:00:00.000Z');
        assert.strictEqual(listing.files[0].sizeBytes, Buffer.byteLength(entry('a') + entry('b') + entry('c')));
        assert.ok(/^\d+(\.\d)? (B|KB|MB|GB)$/.test(listing.files[0].size));
        assert.ok(listing.files.every((file) => file.readable));
    });

    test('names the next tools to call', async () => {
        writeLog('system.log', entry('a'));
        const { hint } = await list();
        assert.ok(hint.includes('magento-log-viewer_searchLogEntries'));
        assert.ok(hint.includes('magento-log-viewer_summarizeLogs'));
    });

    test('returns no log content and no absolute paths', async () => {
        writeLog('system.log', entry('password=hunter2 for jane@example.com'));
        const text = await invokeToolText(tool);
        assert.ok(!text.includes('hunter2'));
        assert.ok(!text.includes('jane@example.com'));
        assert.ok(!text.includes(root));
    });

    test('marks compressed archives as not readable and does not count them', async () => {
        writeLog('system.log.gz', 'binary');
        const [file] = (await list()).files;
        assert.strictEqual(file.readable, false);
        assert.strictEqual(file.note, 'compressed archive');
        assert.strictEqual(file.entries, undefined);
    });

    test('does not list a link that leads out of var/log', async function () {
        if (process.platform === 'win32') {
            this.skip();
        }
        const outside = path.join(root, 'outside.txt');
        fs.writeFileSync(outside, entry('outside'));
        fs.symlinkSync(outside, logPath('escape.log'));
        writeLog('system.log', entry('a'));

        const text = await invokeToolText(tool);

        assert.deepStrictEqual((JSON.parse(text) as Listing).files.map((file) => file.name), ['system.log']);
        assert.ok(!text.includes('outside'));
    });

    test('skips hidden files and directories', async () => {
        writeLog('.hidden.log', entry('a'));
        fs.mkdirSync(logPath('nested'));
        writeLog('system.log', entry('a'));

        assert.deepStrictEqual((await list()).files.map((file) => file.name), ['system.log']);
    });

    test('explains an empty or missing log directory', async () => {
        assert.ok(/no files/.test((await list()).hint));

        removeDirectory(path.join(root, 'var'));
        const listing = await list();
        assert.strictEqual(listing.totalFiles, 0);
        assert.deepStrictEqual(listing.files, []);
    });

    test('keeps the answer within its size budget and reports how many files were left out', async () => {
        for (let index = 0; index < 210; index++) {
            writeLog(`file-${String(index).padStart(3, '0')}.log`, entry('a'));
        }

        const text = await invokeToolText(tool);
        const listing = JSON.parse(text) as Listing;

        assert.strictEqual(listing.totalFiles, 210);
        assert.ok(listing.files.length < 210);
        assert.strictEqual(listing.files.length + listing.omittedFiles, 210);
        assert.ok(text.length < MAX_RESULT_CHARS);
    });

    test('does not read a file above 64 MB to count its entries, but still lists it', async function () {
        if (process.platform === 'win32') {
            this.skip();
        }
        writeLog('small.log', entry('a'), '2025-05-26T00:00:00Z');
        writeLog('huge.log', '', '2025-05-27T00:00:00Z');
        fs.truncateSync(logPath('huge.log'), 65 * 1024 * 1024);

        const { files } = await list();

        const huge = files.find((file) => file.name === 'huge.log')!;
        assert.strictEqual(huge.sizeBytes, 65 * 1024 * 1024);
        assert.strictEqual(huge.readable, true);
        assert.strictEqual(huge.entries, undefined);
        assert.strictEqual(files.find((file) => file.name === 'small.log')!.entries, 1);
    });

    test('counts entries only for the 40 newest files', async () => {
        for (let index = 0; index < 45; index++) {
            writeLog(`file-${String(index).padStart(2, '0')}.log`, entry('a'), new Date(Date.UTC(2025, 4, 1, 0, index)).toISOString());
        }

        const { files } = await list();

        assert.strictEqual(files.filter((file) => file.entries !== undefined).length, 40);
        assert.ok(files.slice(0, 40).every((file) => file.entries === 1));
        assert.ok(files.slice(40).every((file) => file.entries === undefined));
    });

    test('ignores unknown input but refuses input that is not an object', async () => {
        writeLog('system.log', entry('a'));
        assert.strictEqual((JSON.parse(await invokeToolText(tool, { surprise: true })) as Listing).totalFiles, 1);
        await assert.rejects(invokeToolText(tool, 'oops' as unknown as object), /JSON object/);
    });

    test('stops when the call is cancelled', async () => {
        writeLog('system.log', entry('a'));
        const source = new vscode.CancellationTokenSource();
        source.cancel();
        await assert.rejects(invokeToolText(tool, {}, source.token), vscode.CancellationError);
    });

    test('does not ask for confirmation because it returns no log content', () => {
        const prepared = tool.prepareInvocation({ input: {} }) as vscode.PreparedToolInvocation;
        assert.strictEqual(prepared.confirmationMessages, undefined);
        assert.ok(plainText(prepared.invocationMessage as vscode.MarkdownString).includes('log files'));
    });
});
