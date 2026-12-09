import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { Profile } from '../models/Profile.js';
import { Tool } from '../models/Tool.js';
import { Project } from '../models/Project.js';
import { Testimonial } from '../models/Testimonial.js';
import { Certificate } from '../models/Certificate.js';
import { DigitalProduct, effectivePrice } from '../models/DigitalProduct.js';
import { ContactMessage } from '../models/ContactMessage.js';
import { getSettings } from '../models/SiteSettings.js';
import { storage } from '../services/storage/index.js';
import { sendMail } from '../services/email/index.js';
import { contactNotificationEmail } from '../services/email/templates.js';
import { env } from '../config/env.js';

export async function getProfileDoc() {
  return (await Profile.findOne({ key: 'main' })) || (await Profile.create({ key: 'main' }));
}

export const getProfile = asyncHandler(async (_req, res) => {
  const p = (await getProfileDoc()).toObject();
  const settings = await getSettings();
  const hasResume = Boolean(p.resumeFile?.storageKey) && settings.hireMe.resumeVisible;
  delete p.resumeFile;
  // Home page numbers: use the value set in the admin if there is one, otherwise count automatically.
  const [projectCount, reviewCount, clientNames] = await Promise.all([
    Project.countDocuments({ status: 'published' }),
    Testimonial.countDocuments({ status: 'approved' }),
    Testimonial.distinct('name', { status: 'approved' }),
  ]);
  const manual = p.stats || {};
  const pick = (value, auto) => (Number.isInteger(value) ? value : auto);
  const stats = {
    projects: pick(manual.projects, projectCount),
    clients: pick(manual.clients, clientNames.length),
    reviews: pick(manual.reviews, reviewCount),
  };
  res.json({ profile: { ...p, stats, hasResume } });
});

export const getSiteSettings = asyncHandler(async (_req, res) => {
  const s = (await getSettings()).toObject();
  res.json({ settings: s, paystackPublicKey: env.paystackPublicKey || undefined });
});

export const listTools = asyncHandler(async (_req, res) => {
  res.json({ items: await Tool.find({ isActive: true }).sort({ sortOrder: 1 }) });
});

export const listProjects = asyncHandler(async (req, res) => {
  const filter = { status: 'published' };
  if (req.query.featured === 'true') filter.isFeatured = true;
  const items = await Project.find(filter).select('-details').sort({ sortOrder: 1, createdAt: -1 });
  res.json({ items });
});

export const getProject = asyncHandler(async (req, res) => {
  const item = await Project.findOne({ slug: String(req.params.slug), status: 'published' });
  if (!item) throw new AppError(404, 'Project not found');
  res.json({ item });
});

export const listCertificates = asyncHandler(async (req, res) => {
  const filter = { status: 'published' };
  if (req.query.featured === 'true') filter.isFeatured = true;
  res.json({ items: await Certificate.find(filter).sort({ sortOrder: 1, issueDate: -1, createdAt: -1 }) });
});

export const listTestimonials = asyncHandler(async (_req, res) => {
  res.json({ items: await Testimonial.find({ status: 'approved' }).sort({ sortOrder: 1, createdAt: -1 }) });
});

const present = (p) => ({ ...p.toObject(), effectivePrice: effectivePrice(p) });

export const listProducts = (type) =>
  asyncHandler(async (_req, res) => {
    const items = await DigitalProduct.find({ type, status: 'published' }).sort({ sortOrder: 1, createdAt: -1 });
    res.json({ items: items.map(present) });
  });

export const getProduct = (type) =>
  asyncHandler(async (req, res) => {
    const item = await DigitalProduct.findOne({ type, slug: String(req.params.slug), status: 'published' });
    if (!item) throw new AppError(404, 'Product not found');
    res.json({ item: present(item) });
  });

export const submitContact = asyncHandler(async (req, res) => {
  const { website, startedAt, ...data } = req.body;
  // Spam protection: honeypot filled, or form submitted implausibly fast -> pretend success, store nothing.
  const tooFast = typeof startedAt === 'number' && Date.now() - startedAt < 2500;
  if (website || tooFast) return res.status(201).json({ ok: true });
  const msg = await ContactMessage.create(data);
  const to = env.ownerNotifyEmail;
  if (to) sendMail({ to, ...contactNotificationEmail(data) }).catch((e) => console.error('[contact] notify failed', e.message));
  res.status(201).json({ ok: true, id: msg._id });
});

export const downloadResume = asyncHandler(async (_req, res) => {
  const [profile, settings] = await Promise.all([getProfileDoc(), getSettings()]);
  const f = profile.resumeFile;
  if (!settings.hireMe.resumeVisible || !f?.storageKey) throw new AppError(404, 'Résumé is not available');
  await storage.sendPrivate(res, { key: f.storageKey, fileName: f.fileName || 'resume.pdf' });
});
