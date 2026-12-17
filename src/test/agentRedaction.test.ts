/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Copyright (c) 2024-present OpenForge Project Contributors
 */

import * as assert from 'assert';
import { prepareLogText, redactSensitiveData } from '../agent/redaction';

suite('Agent Redaction Test Suite', () => {
    const redacted = (text: string) => redactSensitiveData(text).text;

    suite('masking', () => {
        const maskedExamples: Array<[string, string, string]> = [
            ['a password in JSON', '{"user":"jane","password":"hunter2"}', '{"user":"jane","password":"[redacted]"}'],
            ['an escaped password in JSON', '{\\"password\\":\\"hunter2\\"}', '{\\"password\\":\\"[redacted]\\"}'],
            ['a password assignment', 'connect failed password=hunter2 host=db', 'connect failed password=[redacted] host=db'],
            ['a token in a query string', 'GET /rest?access_token=abc123def&store=1', 'GET /rest?access_token=[redacted]&store=1'],
            ['an API key', 'api_key: 9f8e7d6c5b4a', 'api_key: [redacted]'],
            ['a PHP array style secret', "['client_secret' => 'xyz789']", "['client_secret' => '[redacted]']"],
            ['an authorization header with a bearer token', 'Authorization: Bearer abc.def-ghi_123', 'Authorization: [redacted]'],
            ['a bearer token outside a header', 'sent Bearer abc.def-ghi_123 to the API', 'sent Bearer [redacted] to the API'],
            ['a JWT', `jwt ${['eyJhbGciOiJIUzI1NiJ9', 'eyJzdWIiOiIxMjM0NTY3ODkwIn0', 'dBjftJeZ4CVPmB92K27uhbUJU1p1r'].join('.')}`, 'jwt [redacted-jwt]'],
            ['a cookie header', 'Cookie: PHPSESSID=abc; other=1', 'Cookie: [redacted]'],
            ['credentials in a URL', 'cannot reach mysql://magento:s3cr3t@db.internal:3306/shop', 'cannot reach mysql://magento:[redacted]@db.internal:3306/shop'],
            ['an email address', 'Order for jane.doe+shop@example.co.uk failed', 'Order for [redacted-email] failed'],
            ['an email address in escaped JSON', '{\\"customer_email\\":\\"jane@example.com\\"}', '{\\"customer_email\\":\\"[redacted-email]\\"}'],
        ];

        maskedExamples.forEach(([description, input, expected]) => {
            test(`masks ${description}`, () => {
                assert.strictEqual(redacted(input), expected);
            });
        });

        test('masks a valid payment card number with and without separators', () => {
            assert.strictEqual(redacted('card 4111111111111111 declined'), 'card [redacted-card] declined');
            assert.strictEqual(redacted('card 4111 1111 1111 1111 declined'), 'card [redacted-card] declined');
            assert.strictEqual(redacted('card 4111-1111-1111-1111 declined'), 'card [redacted-card] declined');
        });

        test('counts the masked values', () => {
            assert.strictEqual(redactSensitiveData('a@b.example c@d.example password=x').redactions, 3);
        });
    });

    suite('formats that PHP and Magento write', () => {
        const maskedExamples: Array<[string, string, string]> = [
            ['a form field with brackets', 'login[password]=hunter2', 'login[password]=[redacted]'],
            ['a form field with URL-encoded brackets', 'login%5Bpassword%5D=hunter2&x=1', 'login%5Bpassword%5D=[redacted]&x=1'],
            ['a print_r line', '[password] => hunter2', '[password] => [redacted]'],
            ['a var_dump value', '["password"]=>\n  string(7) "hunter2"', '["password"]=>\n  string(7) "[redacted]"'],
            ['a serialized PHP value', 's:8:"password";s:7:"hunter2";', 's:8:"password";s:7:"[redacted]";'],
            ['a name and value pair', '{"name":"password","value":"hunter2"}', '{"name":"password","value":"[redacted]"}'],
            ['an escaped name and value pair', '{\\"name\\":\\"api_key\\",\\"value\\":\\"abc123def\\"}', '{\\"name\\":\\"api_key\\",\\"value\\":\\"[redacted]\\"}'],
            ['URL credentials without a user', 'redis://:SuperSecret@redis:6379/0', 'redis://:[redacted]@redis:6379/0'],
            ['a password that contains an at sign', 'mysql://user:p@ss@db/shop', 'mysql://user:[redacted]@db/shop'],
            ['a cookie header in JSON', '{"Cookie":"admin=abcdef123456; form_key=XyZ"}', '{"Cookie":"[redacted]"}'],
            ['a Set-Cookie header', 'Set-Cookie: frontend=abc123; path=/', 'Set-Cookie: [redacted]'],
            ['a token authorization scheme', 'Authorization: Token abcdef123456', 'Authorization: [redacted]'],
            ['an authorization header in JSON', '{"Authorization":"OAuth abcdef123456"}', '{"Authorization":"[redacted]"}'],
            ['a short password key', 'user=admin pass=SuperSecret pw=Other', 'user=admin pass=[redacted] pw=[redacted]'],
            ['a form key', 'form_key=abcDEF123456', 'form_key=[redacted]'],
            ['a private key block', '-----BEGIN RSA PRIVATE KEY-----\nMIIEowIBAAKCAQEA\n-----END RSA PRIVATE KEY-----', '[redacted-private-key]'],
            ['cloud and service tokens', 'AKIAABCDEFGHIJKLMNOP sk_live_abcdef1234567890abcd ghp_abcdefghijklmnopqrstuvwxyz0123456789', '[redacted-token] [redacted-token] [redacted-token]'],
            ['database constructor arguments', "PDO->__construct('mysql:host=db', 'magento', 'SuperSecretPassword', Array)", 'PDO->__construct([redacted])'],
            ['a Redis auth argument', "Redis->auth('SuperSecretRedisPw')", 'Redis->auth([redacted])'],
            ['an admin URL secret key', 'GET /admin/dashboard/index/key/0123456789abcdef0123456789abcdef/ HTTP/1.1', 'GET /admin/dashboard/index/key/[redacted]/ HTTP/1.1'],
        ];

        maskedExamples.forEach(([description, input, expected]) => {
            test(`masks ${description}`, () => {
                assert.strictEqual(redacted(input), expected);
            });
        });

        const unchanged = [
            'compass=north bypass=1 passenger=3 pass_count=4',
            'Authorization header missing',
            'cookie banner shown',
            'see /admin/dashboard/index/key/ for the key page',
            'PDO->query(SELECT 1)',
            'name=password value=none',
        ];

        unchanged.forEach(text => {
            test(`keeps "${text}"`, () => {
                assert.strictEqual(redacted(text), text);
            });
        });

        test('masking its own output again changes nothing and counts nothing', () => {
            const sample = maskedExamples.map(([, input]) => input).join('\n');
            const once = redactSensitiveData(sample);
            const twice = redactSensitiveData(once.text);

            assert.ok(once.redactions >= maskedExamples.length);
            assert.strictEqual(twice.text, once.text);
            assert.strictEqual(twice.redactions, 0);
        });
    });

    suite('escape sequences cannot hide a secret', () => {
        const attacks: Array<[string, string]> = [
            ['a sequence that ends in front of the key', 'User-Agent: evil\u001b[ password=hunter2'],
            ['a sequence that swallows a letter of the key', 'x\u001b[password=hunter2'],
            ['a sequence inside the key', 'pass\u001b[0mword=hunter2'],
            ['a sequence in front of a token', 'UA=evil\u001b[ Bearer abcdef123456'],
            ['a sequence inside the value', 'password=hun\u001b[0mter2'],
        ];

        attacks.forEach(([description, input]) => {
            test(`masks the secret with ${description}`, () => {
                const result = prepareLogText(input, true);

                assert.ok(!/hunter2|abcdef123456|hun|ter2/.test(result.text), result.text);
                assert.ok(result.redactions >= 1);
            });
        });

        test('does not count a secret twice when the text has an escape sequence', () => {
            assert.strictEqual(prepareLogText('\u001b[31mpassword=hunter2\u001b[0m', true).redactions, 1);
        });
    });

    suite('leaving harmless text alone', () => {
        const harmless = [
            'Order 100000012 total 59.90 EUR placed at 2025-05-27T19:42:17.646000+00:00',
            'SQLSTATE[HY000]: General error: 1205 Lock wait timeout exceeded',
            'Magento\\Framework\\App\\Cache\\Type\\Config failed with token count 3',
            'timestamp 1748374937646 and id 4111111111111112',
            '#0 /var/www/html/vendor/magento/framework/Foo.php(42): Bar->baz()',
            'user@localhost is not an email address with a top level domain',
        ];

        harmless.forEach(text => {
            test(`keeps "${text.slice(0, 40)}..."`, () => {
                assert.strictEqual(redacted(text), text);
            });
        });
    });

    suite('prepareLogText', () => {
        test('removes terminal escapes and control characters but keeps line breaks and tabs', () => {
            const text = prepareLogText('\u001b[31mred\u001b[0m\u0000 line\n\tnext\r\n', false).text;

            assert.strictEqual(text, 'red line\n\tnext\r\n');
        });

        test('removes characters that can reorder text', () => {
            assert.strictEqual(prepareLogText('safe\u202Eevil', false).text, 'safeevil');
        });

        test('masks only when asked to', () => {
            assert.strictEqual(prepareLogText('password=secret', false).text, 'password=secret');
            assert.strictEqual(prepareLogText('password=secret', true).text, 'password=[redacted]');
        });
    });

    test('handles very long input without long delays', () => {
        const inputs = [
            'a'.repeat(200000),
            'password'.repeat(20000),
            `${'x'.repeat(100000)}@${'y'.repeat(100000)}`,
            'password]'.repeat(20000),
            '-----BEGIN PRIVATE KEY-----'.repeat(7000),
            's:8:"password";'.repeat(10000),
            'pass='.repeat(40000),
            '://'.repeat(60000),
            'Authorization: '.repeat(13000),
            '/key/'.repeat(40000),
            '@'.repeat(200000),
            '[ '.repeat(100000),
            '"value'.repeat(30000),
            'PDO->__construct('.repeat(10000),
            'cookie:'.repeat(30000),
            'eyJ'.repeat(60000),
            '\u001b['.repeat(100000),
        ];

        inputs.forEach(input => {
            const started = Date.now();
            prepareLogText(input, true);
            assert.ok(Date.now() - started < 1500, `${JSON.stringify(input.slice(0, 20))} took ${Date.now() - started} ms`);
        });
    });
});
