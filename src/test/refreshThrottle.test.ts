/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as assert from 'assert';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { LeadingTrailingThrottle } from '../helpers/throttle';
import { ReportViewerProvider } from '../logViewer';
import { BaseLogProvider } from '../providers/baseLogProvider';
import { waitFor } from './support/waitFor';

const INTERVAL_MS = BaseLogProvider.TREE_REFRESH_INTERVAL_MS;
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

suite('Refresh Throttling Test Suite', () => {
    suite('LeadingTrailingThrottle', () => {
        test('runs the first trigger immediately', () => {
            let runs = 0;
            const throttle = new LeadingTrailingThrottle(() => runs++, 50);

            throttle.trigger();

            assert.strictEqual(runs, 1);
            throttle.dispose();
        });

        test('merges triggers inside the interval into one trailing run', async () => {
            let runs = 0;
            const throttle = new LeadingTrailingThrottle(() => runs++, 50);

            for (let index = 0; index < 20; index++) {
                throttle.trigger();
            }
            assert.strictEqual(runs, 1);

            await sleep(120);
            assert.strictEqual(runs, 2);
            throttle.dispose();
        });

        test('runs immediately again after a quiet interval', async () => {
            let runs = 0;
            const throttle = new LeadingTrailingThrottle(() => runs++, 30);

            throttle.trigger();
            await sleep(60);
            throttle.trigger();

            assert.strictEqual(runs, 2);
            throttle.dispose();
        });

        test('does not run a pending trailing call after dispose', async () => {
            let runs = 0;
            const throttle = new LeadingTrailingThrottle(() => runs++, 30);

            throttle.trigger();
            throttle.trigger();
            throttle.dispose();
            await sleep(80);

            assert.strictEqual(runs, 1);
        });
    });

    suite('BaseLogProvider refresh', () => {
        let tempDir: string;
        let provider: ReportViewerProvider;
        let treeChanges: number;

        setup(async function () {
            this.timeout(10000);
            tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'magento-refresh-'));
            fs.mkdirSync(path.join(tempDir, 'var', 'report'), { recursive: true });
            provider = new ReportViewerProvider(tempDir);
            treeChanges = 0;
            const initialized = new Promise<void>(resolve => {
                const subscription = provider.onDidChangeTreeData(() => {
                    subscription.dispose();
                    resolve();
                });
            });
            await initialized;
            await sleep(INTERVAL_MS + 50);
            provider.onDidChangeTreeData(() => treeChanges++);
        });

        teardown(() => {
            provider.dispose();
            fs.rmSync(tempDir, { recursive: true, force: true });
        });

        test('a single refresh updates the tree immediately', () => {
            provider.refresh();

            assert.strictEqual(treeChanges, 1);
        });

        test('a burst of refreshes updates the tree only twice', async () => {
            for (let index = 0; index < 50; index++) {
                provider.refresh();
            }

            await waitFor(() => treeChanges === 2);
            await sleep(INTERVAL_MS + 100);

            assert.strictEqual(treeChanges, 2);
        });
    });
});
