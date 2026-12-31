import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { z } from 'zod';
import { body } from '../src/lib/request';
import { verifyCfSignature } from '../src/lib/commerce/cashfree';
import { indianMobile } from '../src/lib/commerce/checkout-schema';

const req = (b: string, type = 'application/json') => new Request('http://x', { method: 'POST', headers: { 'content-type': type }, body: b }) as never;
const S = z.object({ a: z.string() }).passthrough();

test('rejects NoSQL operators', async () => { await assert.rejects(body(req('{"a":{"$ne":null}}'), S), /Invalid field/); });
test('rejects prototype pollution', async () => { await assert.rejects(body(req('{"a":"x","__proto__":{"admin":true}}'), S), /Invalid field/); });
test('rejects non-JSON bodies', async () => { await assert.rejects(body(req('a=1', 'application/x-www-form-urlencoded'), S), /JSON/); });
test('rejects oversized bodies', async () => { await assert.rejects(body(req(JSON.stringify({ a: 'x'.repeat(600_000) })), S), /too large/); });

test('Cashfree signature: valid, tampered, stale', () => {
  const secret = 'test-secret', raw = '{"data":{"order":{"order_id":"HZ1001"}}}', ts = String(Date.now());
  const sig = crypto.createHmac('sha256', secret).update(ts + raw).digest('base64');
  assert.equal(verifyCfSignature(raw, ts, sig, secret), true);
  assert.equal(verifyCfSignature(raw.replace('1001', '1002'), ts, sig, secret), false);
  assert.equal(verifyCfSignature(raw, String(Date.now() - 3_600_000), crypto.createHmac('sha256', secret).update(String(Date.now() - 3_600_000) + raw).digest('base64'), secret), false);
  assert.equal(verifyCfSignature(raw, ts, null, secret), false);
});

test('Indian mobile normalisation', () => {
  assert.equal(indianMobile.parse('+91 98765-43210'), '9876543210');
  assert.equal(indianMobile.parse('09876543210'), '9876543210');
  assert.equal(indianMobile.safeParse('12345').success, false);
  assert.equal(indianMobile.safeParse('5876543210').success, false);
});
