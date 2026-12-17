/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as assert from 'assert';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { TailingManager } from '../helpers';
import { readFileFromPosition } from '../helpers/tail/reading';
import { InMemoryMemento, createExtensionContextStub } from './support/inMemoryMemento';
import { waitFor } from './support/waitFor';

suite('Tail Reading Test Suite', () => {
    let tempDir: string;
    let logFilePath: string;

    setup(() => {
        tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'magento-tail-reading-'));
        logFilePath = path.join(tempDir, 'system.log');
    });

    teardown(() => {
        fs.rmSync(tempDir, { recursive: true, force: true });
    });

    test('readFileFromPosition returns only the appended bytes', async () => {
        fs.writeFileSync(logFilePath, 'first\n');
        fs.appendFileSync(logFilePath, 'second\n');

        const result = await readFileFromPosition(logFilePath, 'first\n'.length);

        assert.deepStrictEqual(result, { content: 'second\n', newPosition: 13, truncated: false });
    });

    test('readFileFromPosition returns no content when the file did not change', async () => {
        fs.writeFileSync(logFilePath, 'first\n');

        const result = await readFileFromPosition(logFilePath, 6);

        assert.deepStrictEqual(result, { content: '', newPosition: 6, truncated: false });
    });

    test('readFileFromPosition restarts at the beginning when the file was truncated', async () => {
        fs.writeFileSync(logFilePath, 'a much longer entry before the rotation\n');
        const positionBeforeRotation = fs.statSync(logFilePath).size;
        fs.writeFileSync(logFilePath, 'new\n');

        const result = await readFileFromPosition(logFilePath, positionBeforeRotation);

        assert.deepStrictEqual(result, { content: 'new\n', newPosition: 4, truncated: true });
    });

    test('readFileFromPosition returns null for a missing file', async () => {
        const result = await readFileFromPosition(path.join(tempDir, 'missing.log'), 0);

        assert.strictEqual(result, null);
    });

    test('TailingManager keeps delivering lines after the log file was truncated', async function () {
        this.timeout(10000);
        fs.writeFileSync(logFilePath, '');
        const receivedLines: string[] = [];
        const manager = new TailingManager(
            createExtensionContextStub(new InMemoryMemento()),
            async (_filePath, newLines) => {
                receivedLines.push(...newLines);
            },
        );

        try {
            await manager.startTailing(logFilePath);
            fs.appendFileSync(logFilePath, 'entry written before the rotation\n');
            await waitFor(() => receivedLines.length === 1);

            fs.writeFileSync(logFilePath, 'entry after\n');
            await waitFor(() => receivedLines.length === 2);

            assert.deepStrictEqual(receivedLines, ['entry written before the rotation', 'entry after']);
        } finally {
            manager.dispose();
        }
    });

    test('TailingManager does not deliver lines twice when update checks overlap', async () => {
        fs.writeFileSync(logFilePath, '');
        const receivedLines: string[] = [];
        const manager = new TailingManager(
            createExtensionContextStub(new InMemoryMemento()),
            async (_filePath, newLines) => {
                receivedLines.push(...newLines);
            },
        );
        const updateChecks = manager as unknown as { checkForUpdates(): Promise<void> };

        try {
            await manager.startTailing(logFilePath);
            fs.appendFileSync(logFilePath, 'delivered once\n');

            await Promise.all([
                updateChecks.checkForUpdates(),
                updateChecks.checkForUpdates(),
                updateChecks.checkForUpdates(),
            ]);

            assert.deepStrictEqual(receivedLines, ['delivered once']);
        } finally {
            manager.dispose();
        }
    });
});
