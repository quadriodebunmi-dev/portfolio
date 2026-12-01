import { Order } from '../../models/Order.js';
import { Support } from '../../models/Support.js';
import { DigitalProduct } from '../../models/DigitalProduct.js';
import { DownloadToken } from '../../models/DownloadToken.js';
import { env } from '../../config/env.js';
import { AppError } from '../../utils/AppError.js';
import { randomToken, sha256 } from '../../utils/tokens.js';
import { sendMail } from '../email/index.js';
import { purchaseEmail, supportThankYouEmail } from '../email/templates.js';
import { storage } from '../storage/index.js';
import { verifyTransaction, evaluateTransaction } from './paystack.js';

const KINDS = {
  order: { Model: Order, statusField: 'emailStatus' },
  support: { Model: Support, statusField: 'thankYouEmailStatus' },
};

export async function findByReference(reference) {
  const order = await Order.findOne({ paymentReference: reference });
  if (order) return { kind: 'order', doc: order };
  const support = await Support.findOne({ paymentReference: reference });
  if (support) return { kind: 'support', doc: support };
  return null;
}

/**
 * Verifies a transaction with Paystack (never trusting a client callback) and, if it succeeded and matches
 * our own record, atomically marks it paid and triggers fulfilment. Safe to call repeatedly and concurrently.
 */
export async function settleReference(reference) {
  const found = await findByReference(reference);
  if (!found) throw new AppError(404, 'Unknown payment reference');
  const { kind } = found;
  const { Model } = KINDS[kind];
  let doc = found.doc;

  if (doc.paymentStatus !== 'success' && doc.paymentStatus !== 'refunded') {
    const data = await verifyTransaction(reference);
    const result = evaluateTransaction(data, { amount: doc.amount, currency: doc.currency, reference: doc.paymentReference });
    const paystack = { transactionId: data.id, channel: data.channel, paidAmount: data.amount };

    if (result.state === 'success') {
      await Model.findOneAndUpdate(
        { _id: doc._id, paymentStatus: { $in: ['pending', 'failed', 'cancelled'] } },
        { $set: { paymentStatus: 'success', paidAt: data.paid_at ? new Date(data.paid_at) : new Date(), paystack }, $unset: { failureReason: '' } },
      );
    } else if (result.state === 'failed' || result.state === 'cancelled') {
      if (result.reason?.endsWith('_mismatch')) console.error(`[payments] ${result.reason} for ${reference} - review in Paystack dashboard`);
      await Model.updateOne({ _id: doc._id, paymentStatus: { $ne: 'success' } }, { $set: { paymentStatus: result.state, failureReason: result.reason, paystack } });
    }
    doc = await Model.findById(doc._id);
  }

  if (doc.paymentStatus === 'success') {
    await deliver(kind, doc._id);
    doc = await Model.findById(doc._id);
  }
  return { kind, doc };
}

/** Sends the fulfilment email exactly once, guarded by an atomic lock so duplicate webhooks cannot double-send. */
export async function deliver(kind, id) {
  const { Model, statusField } = KINDS[kind];
  const now = new Date();
  const doc = await Model.findOneAndUpdate(
    {
      _id: id,
      paymentStatus: 'success',
      [statusField]: { $ne: 'sent' },
      $or: [{ emailLockUntil: null }, { emailLockUntil: { $lt: now } }],
    },
    { $set: { emailLockUntil: new Date(now.getTime() + 2 * 60_000) }, $inc: { emailAttempts: 1 } },
    { new: true },
  );
  if (!doc) return false;

  try {
    if (kind === 'order') await sendPurchaseEmail(doc);
    else await sendMail({ to: doc.supporterEmail, ...supportThankYouEmail({ supporterName: doc.supporterName, amount: doc.amount }) });
    const done = { [statusField]: 'sent', emailLockUntil: null, lastEmailError: null };
    if (kind === 'order') Object.assign(done, { fulfilmentStatus: 'fulfilled', deliveredAt: new Date() });
    await Model.updateOne({ _id: id }, { $set: done });
    return true;
  } catch (err) {
    console.error(`[email] ${kind} ${doc.paymentReference} failed:`, err.message);
    await Model.updateOne({ _id: id }, { $set: { [statusField]: 'failed', emailLockUntil: null, lastEmailError: String(err.message).slice(0, 300) } });
    return false;
  }
}

async function sendPurchaseEmail(order) {
  const products = await DigitalProduct.find({ _id: { $in: order.items.map((i) => i.product) } }).select('+fileStorageKey');
  const byId = new Map(products.map((p) => [String(p._id), p]));

  // Replace any earlier links so only the newest set is valid.
  await DownloadToken.deleteMany({ order: order._id });
  const expiresAt = new Date(Date.now() + env.downloadTtlHours * 3600_000);
  const links = [];
  for (const item of order.items) {
    const product = byId.get(String(item.product));
    if (!product?.fileStorageKey || !(await storage.exists(product.fileStorageKey))) {
      throw new Error(`File missing for product ${item.title}`);
    }
    const raw = randomToken(32);
    await DownloadToken.create({ order: order._id, product: product._id, tokenHash: sha256(raw), expiresAt, maxDownloads: env.downloadMaxAttempts });
    links.push({ title: item.title, url: `${env.apiUrl}/api/v1/downloads/${raw}` });
  }
  const mail = purchaseEmail({
    buyerName: order.buyerName,
    reference: order.paymentReference,
    items: links,
    ttlHours: env.downloadTtlHours,
    maxDownloads: env.downloadMaxAttempts,
    requestLinkUrl: `${env.clientUrls[0]}/checkout/status?reference=${encodeURIComponent(order.paymentReference)}`,
  });
  await sendMail({ to: order.buyerEmail, ...mail });
}

/** Re-issues the purchase email (new links) for an already-verified paid order. */
export async function redeliverOrder(orderId) {
  const res = await Order.updateOne({ _id: orderId, paymentStatus: 'success' }, { $set: { emailStatus: 'pending', lastResendAt: new Date() }, $unset: { emailLockUntil: '' } });
  if (!res.matchedCount) throw new AppError(409, 'Only verified paid orders can be re-sent');
  return deliver('order', orderId);
}

/** Background job: retry failed emails and reconcile payments whose webhook never arrived. */
export async function runMaintenance() {
  const minAgo = new Date(Date.now() - 60_000);
  for (const kind of ['order', 'support']) {
    const { Model, statusField } = KINDS[kind];
    const toSend = await Model.find({ paymentStatus: 'success', [statusField]: { $in: ['pending', 'failed'] }, emailAttempts: { $lt: 5 }, paidAt: { $lt: minAgo } }).limit(20);
    for (const d of toSend) await deliver(kind, d._id);

    const stale = await Model.find({ paymentStatus: 'pending', createdAt: { $lt: new Date(Date.now() - 5 * 60_000), $gt: new Date(Date.now() - 24 * 3600_000) } }).limit(20);
    for (const d of stale) {
      try {
        await settleReference(d.paymentReference);
      } catch (e) {
        console.error('[maintenance] reconcile failed', d.paymentReference, e.message);
      }
    }
  }
}
