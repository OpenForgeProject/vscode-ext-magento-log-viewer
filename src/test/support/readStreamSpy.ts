/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as fs from 'fs';

export interface ReadStreamSpy {
    starts: Array<number | undefined>;
    restore(): void;
}

/**
 * Records the start offset of every fs.createReadStream call until restore() is called.
 */
export function spyOnReadStreams(): ReadStreamSpy {
    const fsModule: typeof fs = require('fs');
    const original = fsModule.createReadStream;
    const starts: Array<number | undefined> = [];

    fsModule.createReadStream = ((...args: Parameters<typeof fs.createReadStream>) => {
        const options = args[1];
        starts.push(typeof options === 'object' ? options.start : undefined);
        return original(...args);
    }) as typeof fs.createReadStream;

    return {
        starts,
        restore: () => {
            fsModule.createReadStream = original;
        },
    };
}
