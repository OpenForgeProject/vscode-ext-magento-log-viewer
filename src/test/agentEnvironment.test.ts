/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as assert from 'assert';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { assertRootIsAllowed, isEnabledIn } from '../agent/environment';
import { AgentToolError } from '../agent/errors';

suite('Agent Environment Test Suite', () => {
    suite('the tools switch', () => {
        test('are on by default and when nothing turned them off', () => {
            assert.strictEqual(isEnabledIn(undefined), true);
            assert.strictEqual(isEnabledIn({ defaultValue: true }), true);
            assert.strictEqual(isEnabledIn({ defaultValue: true, globalValue: true, workspaceValue: true }), true);
        });

        test('are off when the user turned them off, whatever a project says', () => {
            assert.strictEqual(isEnabledIn({ defaultValue: true, globalValue: false }), false);
            assert.strictEqual(isEnabledIn({ defaultValue: true, globalValue: false, workspaceValue: true }), false);
            assert.strictEqual(isEnabledIn({ defaultValue: true, globalValue: false, workspaceFolderValue: true }), false);
        });

        test('are off when a project turned them off for itself', () => {
            assert.strictEqual(isEnabledIn({ defaultValue: true, workspaceValue: false }), false);
            assert.strictEqual(isEnabledIn({ defaultValue: true, globalValue: true, workspaceFolderValue: false }), false);
        });
    });

    suite('the Magento root', () => {
        let sandbox: string;
        let workspace: string;

        setup(() => {
            sandbox = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'magento-agent-environment-')));
            workspace = path.join(sandbox, 'workspace');
            fs.mkdirSync(path.join(workspace, 'shop'), { recursive: true });
            fs.mkdirSync(path.join(sandbox, 'elsewhere'));
        });

        teardown(() => {
            fs.rmSync(sandbox, { recursive: true, force: true });
        });

        const rejected = (root: string, folders: string[], setByWorkspace = true) =>
            assert.throws(
                () => assertRootIsAllowed(root, folders, setByWorkspace),
                (error: Error) => error instanceof AgentToolError && /user settings/.test(error.message),
            );

        test('may be anywhere when it comes from the user settings or the default', () => {
            assert.doesNotThrow(() => assertRootIsAllowed(path.join(sandbox, 'elsewhere'), [workspace], false));
            assert.doesNotThrow(() => assertRootIsAllowed('/', [workspace], false));
        });

        test('may be the workspace folder or a folder inside it when a project sets it', () => {
            assert.doesNotThrow(() => assertRootIsAllowed(workspace, [workspace], true));
            assert.doesNotThrow(() => assertRootIsAllowed(path.join(workspace, 'shop'), [workspace], true));
        });

        test('may be inside any of several workspace folders', () => {
            const other = path.join(sandbox, 'elsewhere');
            assert.doesNotThrow(() => assertRootIsAllowed(other, [workspace, other], true));
        });

        test('is refused when a project points it outside the workspace', () => {
            rejected(path.join(sandbox, 'elsewhere'), [workspace]);
            rejected(sandbox, [workspace]);
            rejected('/', [workspace]);
            rejected(path.join(workspace, '..', 'elsewhere'), [workspace]);
        });

        test('is refused when no workspace folder is open', () => {
            rejected(workspace, []);
        });

        test('is refused when a link inside the workspace leads out of it', function () {
            if (process.platform === 'win32') {
                this.skip();
            }
            fs.symlinkSync(path.join(sandbox, 'elsewhere'), path.join(workspace, 'link-out'));
            rejected(path.join(workspace, 'link-out'), [workspace]);
        });

        test('does not treat a sibling with the same name prefix as inside the workspace', () => {
            fs.mkdirSync(path.join(sandbox, 'workspace-other'));
            rejected(path.join(sandbox, 'workspace-other'), [workspace]);
        });
    });
});
