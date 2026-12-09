import { startApp } from './helpers.js';
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import mongoose from 'mongoose';

let ctx;
before(async () => {
  mongoose.set('bufferCommands', false); // fail fast instead of waiting for a database in unit tests
  ctx = await startApp();
});
after(() => ctx.close());

const post = (path, body, headers = {}) => fetch(ctx.base + path, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) });

test('webhook: invalid or missing signature is rejected with 401', async () => {
  const body = JSON.stringify({ event: 'charge.success', data: { reference: 'ORD-X', id: 1 } });
  assert.equal((await post('/payments/paystack/webhook', body)).status, 401);
  assert.equal((await post('/payments/paystack/webhook', body, { 'x-paystack-signature': 'deadbeef' })).status, 401);
  const forged = crypto.createHmac('sha512', 'wrong').update(body).digest('hex');
  assert.equal((await post('/payments/paystack/webhook', body, { 'x-paystack-signature': forged })).status, 401);
});

test('webhook: validly signed non-charge events are acknowledged and ignored', async () => {
  const body = JSON.stringify({ event: 'transfer.success', data: {} });
  const sig = crypto.createHmac('sha512', 'sk_test_unit_secret').update(body).digest('hex');
  const res = await post('/payments/paystack/webhook', body, { 'x-paystack-signature': sig });
  assert.equal(res.status, 200);
  assert.equal((await res.json()).ignored, true);
});

test('admin API: no session means 401 on protected routes (including state-changing ones)', async () => {
  for (const [method, path] of [['GET', '/admin/auth/me'], ['GET', '/admin/orders'], ['POST', '/admin/ebooks'], ['DELETE', '/admin/projects/abc'], ['POST', '/admin/certificates'], ['POST', '/admin/uploads/signature'], ['POST', '/admin/orders/abc/resend']]) {
    const res = await fetch(ctx.base + path, { method });
    assert.equal(res.status, 401, `${method} ${path}`);
  }
});

test('admin API: a forged session cookie is rejected', async () => {
  const res = await fetch(ctx.base + '/admin/auth/me', { headers: { Cookie: 'admin_session=not.a.jwt' } });
  assert.equal(res.status, 401);
});

test('admin API: there is no endpoint to mark an order paid', async () => {
  for (const path of ['/admin/orders/abc/mark-paid', '/admin/orders/abc/paid']) {
    const res = await post(path, {});
    assert.ok([401, 404].includes(res.status));
  }
});

test('downloads: malformed tokens are rejected without touching the database', async () => {
  assert.equal((await fetch(ctx.base + '/downloads/short')).status, 404);
  assert.equal((await fetch(ctx.base + '/downloads/' + 'a'.repeat(44))).status, 404);
});

test('checkout: validation rejects bad input and a browser-supplied price is ignored by the schema', async () => {
  const bad = await post('/payments/initialize', { productId: 'nope', buyerName: 'A', buyerEmail: 'x' });
  assert.equal(bad.status, 400);
  const { checkoutSchema } = await import('../src/validators/index.js');
  const parsed = checkoutSchema.parse({ productId: 'a'.repeat(24), buyerName: 'Ada', buyerEmail: 'ada@example.com', price: 1 });
  assert.equal('price' in parsed, false);
});

test('support: invalid payloads are rejected before any payment is created', async () => {
  assert.equal((await post('/support/initialize', { amount: -5, supporterName: 'Ada', supporterEmail: 'ada@example.com' })).status, 400);
  assert.equal((await post('/support/initialize', { amount: 1.5, supporterName: 'Ada', supporterEmail: 'ada@example.com' })).status, 400);
});

test('contact: validates input, and silently drops honeypot / too-fast submissions', async () => {
  assert.equal((await post('/contact', { name: 'A', email: 'bad', subject: '', message: 'x' })).status, 400);
  const spam = await post('/contact', { name: 'Bot', email: 'bot@example.com', subject: 'Hello there', message: 'buy cheap stuff now', website: 'http://spam' });
  assert.equal(spam.status, 201);
  const fast = await post('/contact', { name: 'Fast', email: 'f@example.com', subject: 'Hello there', message: 'This was sent too quickly', startedAt: Date.now() });
  assert.equal(fast.status, 201);
});

test('NoSQL operator injection keys are stripped from request bodies', async () => {
  const { sanitizeInput } = await import('../src/middleware/sanitize.js');
  const req = { body: { email: { $ne: '' }, 'a.b': 1, nested: { $where: 'x', ok: 1 } }, params: {}, query: {} };
  sanitizeInput(req, {}, () => {});
  assert.deepEqual(req.body, { email: {}, nested: { ok: 1 } });
});

test('unknown API routes return JSON 404', async () => {
  const res = await fetch(ctx.base + '/nope');
  assert.equal(res.status, 404);
});
