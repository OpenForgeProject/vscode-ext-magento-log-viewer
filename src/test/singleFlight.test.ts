/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as assert from 'assert';
import { SingleFlightRunner } from '../helpers/singleFlight';

class Deferred<T> {
    public readonly promise: Promise<T>;
    public resolve!: (value: T) => void;
    public reject!: (reason: unknown) => void;

    constructor() {
        this.promise = new Promise<T>((resolve, reject) => {
            this.resolve = resolve;
            this.reject = reject;
        });
    }
}

suite('SingleFlightRunner Test Suite', () => {
    let computations: Deferred<number>[];
    let applied: number[];

    const createRunner = () =>
        new SingleFlightRunner(
            () => {
                const computation = new Deferred<number>();
                computations.push(computation);
                return computation.promise;
            },
            (result) => applied.push(result),
        );

    const flushPromises = () => new Promise(resolve => setImmediate(resolve));

    setup(() => {
        computations = [];
        applied = [];
    });

    test('applies the result of a single run', async () => {
        const runner = createRunner();

        const run = runner.run();
        computations[0].resolve(1);
        await run;

        assert.deepStrictEqual(applied, [1]);
    });

    test('never runs two computations at the same time', async () => {
        const runner = createRunner();

        const firstRun = runner.run();
        const mergedRuns = [runner.run(), runner.run(), runner.run()];
        await Promise.all(mergedRuns);

        assert.strictEqual(computations.length, 1);

        computations[0].resolve(1);
        await flushPromises();
        computations[1].resolve(2);
        await firstRun;

        assert.strictEqual(computations.length, 2);
    });

    test('applies the result of the follow-up run last', async () => {
        const runner = createRunner();

        const run = runner.run();
        runner.run();
        computations[0].resolve(1);
        await flushPromises();
        computations[1].resolve(2);
        await run;

        assert.deepStrictEqual(applied, [1, 2]);
    });

    test('does not apply a result after dispose', async () => {
        const runner = createRunner();

        const run = runner.run();
        runner.run();
        runner.dispose();
        computations[0].resolve(1);
        await run;

        assert.deepStrictEqual(applied, []);
        assert.strictEqual(computations.length, 1);
    });

    test('can run again after a computation failed', async () => {
        const runner = createRunner();

        const failingRun = runner.run();
        computations[0].reject(new Error('count failed'));
        await assert.rejects(failingRun, /count failed/);

        const nextRun = runner.run();
        computations[1].resolve(3);
        await nextRun;

        assert.deepStrictEqual(applied, [3]);
    });
});
