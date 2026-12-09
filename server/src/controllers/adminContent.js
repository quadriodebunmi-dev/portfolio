import path from 'node:path';
import fs from 'node:fs/promises';
import crypto from 'node:crypto';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { safeFileName, csvCell } from '../utils/text.js';
import { audit, AuditLog } from '../models/AuditLog.js';
import { Order } from '../models/Order.js';
import { Support } from '../models/Support.js';
import { Project } from '../models/Project.js';
import { Certificate } from '../models/Certificate.js';
import { DigitalProduct } from '../models/DigitalProduct.js';
import { ContactMessage } from '../models/ContactMessage.js';
import { getSettings } from '../models/SiteSettings.js';
import { getProfileDoc } from './public.js';
import { storage } from '../services/storage/index.js';
import { redeliverOrder } from '../services/payments/settlement.js';
import { hasValidSignature } from '../middleware/upload.js';

/* ---------- Singletons: profile & settings ---------- */
export const getAdminProfile = asyncHandler(async (_req, res) => {
  const p = (await getProfileDoc()).toObject();
  res.json({ profile: { ...p, resumeFile: p.resumeFile?.storageKey ? { fileName: p.resumeFile.fileName, fileSize: p.resumeFile.fileSize } : null } });
});

export const updateAdminProfile = asyncHandler(async (req, res) => {
  const p = await getProfileDoc();
  p.set(req.body);
  await p.save();
  await audit(req, 'update', 'profile', p._id);
  res.json({ ok: true });
});

export const removeResume = asyncHandler(async (req, res) => {
  const p = await getProfileDoc();
  if (p.resumeFile?.storageKey) await storage.remove(p.resumeFile.storageKey).catch(() => {});
  p.resumeFile = undefined;
  await p.save();
  await audit(req, 'delete', 'resume');
  res.json({ ok: true });
});

export const getAdminSettings = asyncHandler(async (_req, res) => res.json({ settings: (await getSettings()).toObject() }));

export const updateAdminSettings = asyncHandler(async (req, res) => {
  const s = await getSettings();
  if (req.body.support.maxAmount < req.body.support.minAmount) throw new AppError(400, 'Maximum support amount must be at least the minimum');
  s.set(req.body);
  await s.save();
  await audit(req, 'update', 'settings', s._id);
  res.json({ ok: true });
});

/* ---------- Uploads ---------- */
async function finishUpload(req, folder, { isPublic }) {
  if (!req.file) throw new AppError(400, 'Choose a file to upload');
  const ext = path.extname(req.file.originalname).toLowerCase();
  try {
    if (!hasValidSignature(req.file.path, ext)) throw new AppError(400, 'The file contents do not match its type');
    const key = `${isPublic ? 'public' : 'private'}/${folder}/${crypto.randomUUID()}${ext}`;
    await storage.putFile(req.file.path, key, { contentType: req.file.mimetype });
    return { key, ext, fileName: safeFileName(req.file.originalname), fileSize: req.file.size };
  } finally {
    fs.rm(req.file.path, { force: true }).catch(() => {});
  }
}

export const uploadImage = asyncHandler(async (req, res) => {
  const r = await finishUpload(req, 'images', { isPublic: true });
  await audit(req, 'upload', 'image', r.key);
  res.status(201).json({ url: storage.publicUrl(r.key), key: r.key });
});

export const uploadProductFile = asyncHandler(async (req, res) => {
  const r = await finishUpload(req, 'products', { isPublic: false });
  await audit(req, 'upload', 'product_file', r.key, { fileName: r.fileName });
  res.status(201).json({ fileStorageKey: r.key, fileName: r.fileName, fileSize: r.fileSize });
});

export const uploadResume = asyncHandler(async (req, res) => {
  if (req.file && path.extname(req.file.originalname).toLowerCase() !== '.pdf') {
    await fs.rm(req.file.path, { force: true });
    throw new AppError(400, 'Résumé must be a PDF');
  }
  const r = await finishUpload(req, 'resume', { isPublic: false });
  const p = await getProfileDoc();
  const old = p.resumeFile?.storageKey;
  p.resumeFile = { storageKey: r.key, fileName: r.fileName, fileSize: r.fileSize };
  await p.save();
  if (old) storage.remove(old).catch(() => {});
  await audit(req, 'upload', 'resume', r.key);
  res.status(201).json({ resumeFile: { fileName: r.fileName, fileSize: r.fileSize } });
});

/* ---------- Product hooks ---------- */
export async function productBeforeSave(data, existing) {
  const price = data.price ?? existing?.price;
  const discount = data.discountPrice === undefined ? existing?.discountPrice : data.discountPrice;
  if (discount != null && discount >= price) throw new AppError(400, 'Discount price must be lower than the price');
  const status = data.status ?? existing?.status ?? 'draft';
  const key = data.fileStorageKey ?? existing?.fileStorageKey;
  if (status === 'published' && !key) throw new AppError(400, 'Upload the downloadable file before publishing');
  if (data.fileStorageKey && !/^private\/products\/[\w.-]+$/.test(data.fileStorageKey)) throw new AppError(400, 'Invalid file reference');
}

export async function productBeforeDelete(product) {
  if (await Order.exists({ 'items.product': product._id, paymentStatus: 'success' })) {
    throw new AppError(409, 'This product has paid orders. Archive it instead of deleting it.');
  }
  const key = (await DigitalProduct.findById(product._id).select('+fileStorageKey'))?.fileStorageKey;
  if (key) await storage.remove(key).catch(() => {});
}

/* ---------- Dashboard, orders, support ---------- */
export const dashboard = asyncHandler(async (_req, res) => {
  const [projects, certificates, ebooks, sourceCodes, sales, support, unread, recentOrders, recentSupport] = await Promise.all([
    Project.countDocuments(),
    Certificate.countDocuments(),
    DigitalProduct.countDocuments({ type: 'ebook', status: 'published' }),
    DigitalProduct.countDocuments({ type: 'source_code', status: 'published' }),
    Order.aggregate([{ $match: { paymentStatus: 'success' } }, { $group: { _id: null, count: { $sum: 1 }, total: { $sum: '$amount' } } }]),
    Support.aggregate([{ $match: { paymentStatus: 'success' } }, { $group: { _id: null, count: { $sum: 1 }, total: { $sum: '$amount' } } }]),
    ContactMessage.countDocuments({ status: 'unread' }),
    Order.find().sort({ createdAt: -1 }).limit(6),
    Support.find().sort({ createdAt: -1 }).limit(4),
  ]);
  res.json({
    totals: {
      projects,
      certificates,
      publishedEbooks: ebooks,
      publishedSourceCodes: sourceCodes,
      successfulSales: sales[0]?.count || 0,
      salesAmount: sales[0]?.total || 0,
      supportCount: support[0]?.count || 0,
      supportAmount: support[0]?.total || 0,
      unreadMessages: unread,
    },
    recentOrders,
    recentSupport,
  });
});

function orderFilter(q) {
  const f = {};
  if (q.status) f.paymentStatus = String(q.status);
  if (q.product) f['items.product'] = String(q.product);
  if (q.email) f.buyerEmail = new RegExp(String(q.email).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  if (q.from || q.to) {
    f.createdAt = {};
    if (q.from) f.createdAt.$gte = new Date(String(q.from));
    if (q.to) f.createdAt.$lte = new Date(`${String(q.to)}T23:59:59.999Z`);
  }
  return f;
}

export const listOrders = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = 25;
  const filter = orderFilter(req.query);
  const [items, total] = await Promise.all([Order.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit), Order.countDocuments(filter)]);
  res.json({ items, total, page, pages: Math.ceil(total / limit) });
});

export const getOrder = asyncHandler(async (req, res) => {
  const item = await Order.findById(req.params.id);
  if (!item) throw new AppError(404, 'Order not found');
  res.json({ item });
});

export const resendOrderEmail = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw new AppError(404, 'Order not found');
  // Only verified paid orders qualify. There is deliberately no endpoint to mark an order as paid.
  const sent = await redeliverOrder(order._id);
  await audit(req, 'resend_delivery', 'order', order._id, { sent });
  res.json({ ok: sent, message: sent ? 'Email sent' : 'Email could not be sent. Check the delivery status for details.' });
});

export const exportOrders = asyncHandler(async (req, res) => {
  const rows = await Order.find(orderFilter(req.query)).sort({ createdAt: -1 }).limit(10000);
  const head = ['Reference', 'Created', 'Buyer', 'Email', 'Items', 'Amount (NGN)', 'Status', 'Email status', 'Paid at'];
  const lines = [head.map(csvCell).join(',')];
  for (const o of rows) {
    lines.push(
      [o.paymentReference, o.createdAt.toISOString(), o.buyerName, o.buyerEmail, o.items.map((i) => i.title).join('; '), (o.amount / 100).toFixed(2), o.paymentStatus, o.emailStatus, o.paidAt?.toISOString() || '']
        .map(csvCell)
        .join(','),
    );
  }
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="orders.csv"');
  await audit(req, 'export', 'orders', undefined, { rows: rows.length });
  res.send(lines.join('\n'));
});

export const listSupports = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = 25;
  const filter = {};
  if (req.query.status) filter.paymentStatus = String(req.query.status);
  const [items, total] = await Promise.all([Support.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit), Support.countDocuments(filter)]);
  res.json({ items, total, page, pages: Math.ceil(total / limit) });
});

/* ---------- Contact messages ---------- */
export const listMessages = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = String(req.query.status);
  if (req.query.q) {
    const rx = new RegExp(String(req.query.q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { subject: rx }, { message: rx }];
  }
  res.json({ items: await ContactMessage.find(filter).sort({ createdAt: -1 }).limit(200) });
});

export const updateMessage = asyncHandler(async (req, res) => {
  const m = await ContactMessage.findByIdAndUpdate(req.params.id, { $set: { status: req.body.status } }, { new: true });
  if (!m) throw new AppError(404, 'Message not found');
  res.json({ item: m });
});

export const deleteMessage = asyncHandler(async (req, res) => {
  const m = await ContactMessage.findByIdAndDelete(req.params.id);
  if (!m) throw new AppError(404, 'Message not found');
  await audit(req, 'delete', 'contact_message', m._id);
  res.json({ ok: true });
});

export const listAudit = asyncHandler(async (_req, res) => {
  res.json({ items: await AuditLog.find().sort({ createdAt: -1 }).limit(200) });
});

