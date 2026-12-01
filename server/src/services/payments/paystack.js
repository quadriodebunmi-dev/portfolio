import crypto from 'node:crypto';
import { env } from '../../config/env.js';
import { AppError } from '../../utils/AppError.js';

const BASE = 'https://api.paystack.co';

async function call(path, init = {}) {
  if (!env.paystackSecretKey) throw new AppError(503, 'Payments are not configured yet');
  let res;
  try {
    res = await fetch(BASE + path, {
      ...init,
      headers: { Authorization: `Bearer ${env.paystackSecretKey}`, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new AppError(502, 'Could not reach the payment provider. Please try again.');
  }
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.status) {
    console.error('[paystack] error', res.status, json?.message);
    throw new AppError(502, 'The payment provider returned an error. Please try again.');
  }
  return json.data;
}

export const initializeTransaction = ({ email, amountKobo, reference, callbackUrl, metadata }) =>
  call('/transaction/initialize', {
    method: 'POST',
    body: JSON.stringify({ email, amount: amountKobo, currency: 'NGN', reference, callback_url: callbackUrl, metadata }),
  });

export const verifyTransaction = (reference) => call(`/transaction/verify/${encodeURIComponent(reference)}`);

/** Paystack signs the raw request body with HMAC-SHA512 using your secret key. */
export function verifyWebhookSignature(rawBody, signature, secret = env.paystackSecretKey) {
  if (!secret || !signature || !rawBody) return false;
  const expected = crypto.createHmac('sha512', secret).update(rawBody).digest('hex');
  const a = Buffer.from(expected);
  const b = Buffer.from(String(signature));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/**
 * Compares a verified Paystack transaction to what we expect from our own records.
 * Returns { state: 'success' | 'failed' | 'cancelled' | 'pending', reason? }.
 */
export function evaluateTransaction(data, { amount, currency, reference }) {
  switch (data?.status) {
    case 'success': {
      if (data.reference !== reference) return { state: 'failed', reason: 'reference_mismatch' };
      if (data.currency !== currency) return { state: 'failed', reason: 'currency_mismatch' };
      if (!Number.isInteger(data.amount) || data.amount !== amount) return { state: 'failed', reason: 'amount_mismatch' };
      return { state: 'success' };
    }
    case 'failed':
    case 'reversed':
      return { state: 'failed', reason: data.status };
    case 'abandoned':
      return { state: 'cancelled', reason: 'abandoned' };
    default:
      return { state: 'pending' };
  }
}
