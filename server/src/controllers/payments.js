import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { env } from '../config/env.js';
import { DigitalProduct, effectivePrice } from '../models/DigitalProduct.js';
import { Order } from '../models/Order.js';
import { Support } from '../models/Support.js';
import { DownloadToken } from '../models/DownloadToken.js';
import { PaymentEvent } from '../models/PaymentEvent.js';
import { getSettings } from '../models/SiteSettings.js';
import { initializeTransaction, verifyWebhookSignature } from '../services/payments/paystack.js';
import { settleReference, findByReference, redeliverOrder } from '../services/payments/settlement.js';
import { storage } from '../services/storage/index.js';
import { makeReference, sha256, TOKEN_RE } from '../utils/tokens.js';
import { maskEmail } from '../utils/text.js';

const callback = (reference) => `${env.clientUrls[0]}/checkout/status?reference=${encodeURIComponent(reference)}`;

/** POST /payments/initialize - the price always comes from the database, never from the browser. */
export const initializeOrder = asyncHandler(async (req, res) => {
  const { productId, buyerName, buyerEmail, acceptedTerms } = req.body;
  const product = await DigitalProduct.findOne({ _id: productId, status: 'published' }).select('+fileStorageKey');
  if (!product) throw new AppError(404, 'This product is not available');
  if (!product.fileStorageKey) throw new AppError(409, 'This product is not ready for purchase yet');
  if (product.licenseTerms && !acceptedTerms) throw new AppError(400, 'Please accept the license terms to continue');

  const amount = effectivePrice(product);
  if (amount < env.minChargeKobo) throw new AppError(409, 'This product cannot be purchased right now');

  const order = await Order.create({
    buyerName,
    buyerEmail,
    items: [{ product: product._id, title: product.title, price: amount, type: product.type }],
    amount,
    currency: product.currency || 'NGN',
    paymentReference: makeReference('ORD'),
    termsAcceptedAt: acceptedTerms ? new Date() : undefined,
  });
  try {
    const tx = await initializeTransaction({
      email: buyerEmail,
      amountKobo: amount,
      reference: order.paymentReference,
      callbackUrl: callback(order.paymentReference),
      metadata: { kind: 'order', orderId: String(order._id), product: product.title },
    });
    res.status(201).json({ authorizationUrl: tx.authorization_url, reference: order.paymentReference });
  } catch (e) {
    await Order.updateOne({ _id: order._id }, { $set: { paymentStatus: 'failed', failureReason: 'init_failed' } });
    throw e;
  }
});

/** POST /support/initialize */
export const initializeSupport = asyncHandler(async (req, res) => {
  const { amount, supporterName, supporterEmail, message } = req.body;
  const s = (await getSettings()).support;
  if (!s.enabled) throw new AppError(409, 'Support payments are currently turned off');
  const allowed = s.suggestedAmounts.includes(amount) || (s.allowCustom && amount >= s.minAmount && amount <= s.maxAmount);
  if (!allowed || amount < env.minChargeKobo) throw new AppError(400, 'That amount is not allowed');

  const support = await Support.create({ supporterName, supporterEmail, message, amount, paymentReference: makeReference('SUP') });
  try {
    const tx = await initializeTransaction({
      email: supporterEmail,
      amountKobo: amount,
      reference: support.paymentReference,
      callbackUrl: callback(support.paymentReference),
      metadata: { kind: 'support', supportId: String(support._id) },
    });
    res.status(201).json({ authorizationUrl: tx.authorization_url, reference: support.paymentReference });
  } catch (e) {
    await Support.updateOne({ _id: support._id }, { $set: { paymentStatus: 'failed', failureReason: 'init_failed' } });
    throw e;
  }
});

/** GET /payments/verify/:reference and /support/verify/:reference - the redirect is NOT proof; we ask Paystack. */
export const verifyReference = (expectedKind) =>
  asyncHandler(async (req, res) => {
    const reference = String(req.params.reference).slice(0, 80);
    const found = await findByReference(reference);
    if (!found || found.kind !== expectedKind) throw new AppError(404, 'Unknown payment reference');
    const { kind, doc } = await settleReference(reference);
    res.setHeader('Cache-Control', 'no-store');
    if (kind === 'order') {
      return res.json({ kind, status: doc.paymentStatus, emailStatus: doc.paymentStatus === 'success' ? doc.emailStatus : undefined, items: doc.items.map((i) => i.title), email: maskEmail(doc.buyerEmail), amount: doc.amount });
    }
    res.json({ kind, status: doc.paymentStatus, name: doc.supporterName, amount: doc.amount });
  });

/** POST /payments/paystack/webhook (raw body). */
export const paystackWebhook = asyncHandler(async (req, res) => {
  const raw = req.body; // Buffer, via express.raw
  if (!Buffer.isBuffer(raw) || !verifyWebhookSignature(raw, req.get('x-paystack-signature'))) {
    return res.status(401).json({ error: { message: 'Invalid signature' } });
  }
  let event;
  try {
    event = JSON.parse(raw.toString('utf8'));
  } catch {
    return res.status(400).json({ error: { message: 'Malformed payload' } });
  }
  const reference = event?.data?.reference;
  if (event?.event !== 'charge.success' || !reference) return res.json({ ok: true, ignored: true });

  const eventKey = `${event.event}:${event.data.id}:${reference}`;
  let record;
  try {
    record = await PaymentEvent.create({ eventKey, event: event.event, reference });
  } catch (e) {
    if (e.code !== 11000) throw e;
    record = await PaymentEvent.findOne({ eventKey });
    if (record?.processedAt) return res.json({ ok: true, duplicate: true }); // already handled
  }
  if (!(await findByReference(reference))) return res.json({ ok: true, ignored: true }); // not one of ours
  await settleReference(reference); // re-verifies with Paystack; idempotent
  await PaymentEvent.updateOne({ eventKey }, { $set: { processedAt: new Date() } });
  res.json({ ok: true });
});

/** POST /payments/resend - buyers can request fresh links. Always answers generically to avoid leaking order data. */
export const resendDelivery = asyncHandler(async (req, res) => {
  const { reference, email } = req.body;
  const order = await Order.findOne({ paymentReference: reference, buyerEmail: email, paymentStatus: 'success' });
  const recently = order?.lastResendAt && Date.now() - order.lastResendAt.getTime() < 2 * 60_000;
  if (order && !recently) await redeliverOrder(order._id);
  res.json({ ok: true, message: 'If we found a matching paid order, a new email is on its way.' });
});

/** GET /downloads/:token */
export const download = asyncHandler(async (req, res) => {
  const token = String(req.params.token);
  if (!TOKEN_RE.test(token)) throw new AppError(404, 'This download link is not valid');
  const now = new Date();
  // Atomically consume one download if the link is valid, unexpired, unrevoked and under its limit.
  const rec = await DownloadToken.findOneAndUpdate(
    { tokenHash: sha256(token), revokedAt: null, expiresAt: { $gt: now }, $expr: { $lt: ['$downloads', '$maxDownloads'] } },
    { $inc: { downloads: 1 } },
    { new: true },
  );
  if (!rec) throw new AppError(410, 'This download link has expired or is no longer valid. You can request a new one from your order page.');
  const [order, product] = await Promise.all([Order.findById(rec.order), DigitalProduct.findById(rec.product).select('+fileStorageKey')]);
  if (!order || order.paymentStatus !== 'success' || !product?.fileStorageKey) throw new AppError(404, 'This download is not available');
  await storage.sendPrivate(res, { key: product.fileStorageKey, fileName: product.fileName || `${product.slug}` });
});
