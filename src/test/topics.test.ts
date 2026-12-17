/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as assert from 'assert';
import { assignTopic } from '../helpers/topics';

suite('Topic Detection Test Suite', () => {
    suite('keywords', () => {
        const expectedTopics: Array<[string, string]> = [
            ['Database connection established successfully', 'Database'],
            ['mysql server has gone away', 'Database'],
            ['Cache invalidation completed', 'Cache'],
            ['Order 1000000123 could not be placed', 'Order'],
            ['REST API call failed', 'API'],
            ['Customer logout failed', 'Customer'],
            ['Tax rule could not be loaded', 'Tax'],
        ];

        expectedTopics.forEach(([message, topic]) => {
            test(`"${message}" belongs to ${topic}`, () => {
                assert.strictEqual(assignTopic(message), topic);
            });
        });

        test('does not find short keywords inside other words', () => {
            assert.strictEqual(assignTopic('Syntax error near line 5'), 'Other');
            assert.strictEqual(assignTopic('Cannot restore the previous state'), 'Other');
            assert.strictEqual(assignTopic('border radius is invalid'), 'Other');
            assert.strictEqual(assignTopic('Important notice about the update'), 'Other');
        });

        const expectedIdentifierTopics: Array<[string, string]> = [
            ['Error in observer sales_order_place_after', 'Order'],
            ['Magento\\Sales\\Model\\OrderRepository failed', 'Order'],
            ['Unable to load customer_entity row', 'Customer'],
            ['Cannot write to core_config_data', 'Configuration'],
            ['Stripe_Payment failure', 'Payment'],
            ['Undefined variable $storeId in ThemeResolver', 'Theme/Layout'],
        ];

        expectedIdentifierTopics.forEach(([message, topic]) => {
            test(`finds ${topic} in the identifiers of "${message}"`, () => {
                assert.strictEqual(assignTopic(message), topic);
            });
        });

        test('returns Other when nothing matches', () => {
            assert.strictEqual(assignTopic('Something unexpected happened'), 'Other');
        });
    });

    suite('explicit prefix', () => {
        test('uses the text before the first colon as topic', () => {
            assert.strictEqual(assignTopic("Broken reference: the 'x' element cannot be added"), 'Broken reference');
        });

        test('ignores a JSON context as prefix', () => {
            assert.strictEqual(assignTopic('{"exception":"[object] (Foo)"} []'), 'Other');
        });

        test('ignores a prefix with brackets, for example an SQL state', () => {
            assert.strictEqual(assignTopic('SQLSTATE[HY000]: General error: 1205 Lock wait'), 'Database');
        });

        test('ignores the scheme of a URL', () => {
            assert.strictEqual(assignTopic('http://shop.example/checkout failed'), 'Checkout');
        });

        test('ignores a prefix that is too long to be a topic', () => {
            const longPrefix = 'x'.repeat(61);

            assert.strictEqual(assignTopic(`${longPrefix}: something`), 'Other');
        });
    });
});
