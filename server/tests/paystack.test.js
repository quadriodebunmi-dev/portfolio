import './helpers.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { verifyWebhookSignature, evaluateTransaction } from '../src/services/payments/paystack.js';

const sign = (body, secret = 'sk_test_unit_secret') => crypto.createHmac('sha512', secret).update(body).digest('hex');

test('webhook signature: accepts a correct HMAC-SHA512 of the raw body', () => {
  const body = Buffer.from(JSON.stringify({ event: 'charge.success' }));
  assert.equal(verifyWebhookSignature(body, sign(body)), true);
});

test('webhook signature: rejects wrong secret, tampered body, missing or malformed signature', () => {
  const body = Buffer.from('{"event":"charge.success","data":{"amount":500000}}');
  assert.equal(verifyWebhookSignature(body, sign(body, 'other_secret')), false);
  assert.equal(verifyWebhookSignature(Buffer.from(body.toString().replace('500000', '1')), sign(body)), false);
  assert.equal(verifyWebhookSignature(body, undefined), false);
  assert.equal(verifyWebhookSignature(body, 'abc'), false);
});

const expected = { amount: 500000, currency: 'NGN', reference: 'ORD-1' };
const tx = (o = {}) => ({ status: 'success', amount: 500000, currency: 'NGN', reference: 'ORD-1', ...o });

test('evaluateTransaction: success only when amount, currency and reference all match', () => {
  assert.deepEqual(evaluateTransaction(tx(), expected), { state: 'success' });
  assert.equal(evaluateTransaction(tx({ amount: 400000 }), expected).reason, 'amount_mismatch');
  assert.equal(evaluateTransaction(tx({ amount: 500000.5 }), expected).state, 'failed');
  assert.equal(evaluateTransaction(tx({ currency: 'USD' }), expected).reason, 'currency_mismatch');
  assert.equal(evaluateTransaction(tx({ reference: 'ORD-2' }), expected).reason, 'reference_mismatch');
});

test('evaluateTransaction: failed, abandoned and pending states never grant access', () => {
  assert.equal(evaluateTransaction(tx({ status: 'failed' }), expected).state, 'failed');
  assert.equal(evaluateTransaction(tx({ status: 'reversed' }), expected).state, 'failed');
  assert.equal(evaluateTransaction(tx({ status: 'abandoned' }), expected).state, 'cancelled');
  assert.equal(evaluateTransaction(tx({ status: 'ongoing' }), expected).state, 'pending');
  assert.equal(evaluateTransaction(null, expected).state, 'pending');
});
