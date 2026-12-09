import { Profile } from '../../models/Profile.js';
import { Project } from '../../models/Project.js';
import { Tool } from '../../models/Tool.js';
import { Testimonial } from '../../models/Testimonial.js';
import { Certificate } from '../../models/Certificate.js';
import { DigitalProduct, effectivePrice } from '../../models/DigitalProduct.js';
import { getSettings } from '../../models/SiteSettings.js';
import { env } from '../../config/env.js';

const TTL_MS = 60_000;
let cache = { at: 0, text: '' };

const clip = (s = '', n = 300) => {
  const t = String(s).replace(/\s+/g, ' ').trim();
  return t.length > n ? `${t.slice(0, n - 1)}…` : t;
};
const naira = (kobo) => `NGN ${(kobo / 100).toLocaleString('en-NG', { maximumFractionDigits: 2 })}`;
const list = (a) => (a?.length ? a.join(', ') : '');

function productLine(p, path) {
  const price = effectivePrice(p);
  const onSale = price < p.price;
  return [
    `- ${p.title} (${p.type === 'ebook' ? 'e-book' : 'source code'})`,
    `  Price: ${naira(price)}${onSale ? ` (discounted from ${naira(p.price)})` : ''}`,
    p.category && `  Category: ${p.category}`,
    p.description && `  About: ${clip(p.description, 350)}`,
    p.features?.length && `  Features: ${clip(list(p.features.slice(0, 8)), 300)}`,
    p.technologies?.length && `  Technologies: ${list(p.technologies)}`,
    p.prerequisites && `  Prerequisites: ${clip(p.prerequisites, 150)}`,
    p.previewUrl && `  Preview: ${p.previewUrl}`,
    p.demoUrl && `  Demo: ${p.demoUrl}`,
    `  Page: ${path}/${p.slug}`,
  ]
    .filter(Boolean)
    .join('\n');
}

/**
 * Builds a plain-text snapshot of everything the assistant may talk about. Only public data is included:
 * published projects/products and approved testimonials. Private file keys, orders, buyers and contact
 * messages are never read here.
 */
async function build() {
  const [profile, settings, tools, projects, products, testimonials, certificates] = await Promise.all([
    Profile.findOne({ key: 'main' }).lean(),
    getSettings().then((s) => s.toObject()),
    Tool.find({ isActive: true }).sort({ sortOrder: 1 }).select('name').lean(),
    Project.find({ status: 'published' }).select('-details').sort({ sortOrder: 1, createdAt: -1 }).limit(40).lean(),
    DigitalProduct.find({ status: 'published' }).sort({ sortOrder: 1, createdAt: -1 }).limit(60).lean(),
    Testimonial.find({ status: 'approved' }).sort({ sortOrder: 1, createdAt: -1 }).limit(8).lean(),
    Certificate.find({ status: 'published' }).sort({ sortOrder: 1, issueDate: -1 }).limit(30).lean(),
  ]);

  const site = env.clientUrls[0] || '';
  const out = [];

  out.push('## Owner');
  out.push(`Name: ${profile?.name || 'the site owner'}`);
  if (profile?.title) out.push(`Title: ${profile.title}`);
  if (profile?.shortBio) out.push(`Short bio: ${clip(profile.shortBio, 500)}`);
  if (profile?.bio) out.push(`Bio: ${clip(profile.bio, 1500)}`);
  if (tools.length) out.push(`Tools and technologies: ${list(tools.map((t) => t.name))}`);

  out.push('\n## Contact');
  if (profile?.contactEmail) out.push(`Email: ${profile.contactEmail}`);
  if (settings.contact?.phone) out.push(`Phone: ${settings.contact.phone}`);
  if (settings.contact?.location) out.push(`Location: ${settings.contact.location}`);
  for (const l of profile?.socialLinks || []) out.push(`${l.label}: ${l.url}`);
  out.push(`Contact form: ${site}/contact`);
  if (settings.contact?.pageText) out.push(`Note: ${clip(settings.contact.pageText, 400)}`);

  const h = settings.hireMe || {};
  out.push('\n## Hiring and availability');
  out.push(`Availability: ${h.availability || 'available'}${h.availabilityNote ? ` - ${clip(h.availabilityNote, 200)}` : ''}`);
  if (h.statement) out.push(`Statement: ${clip(h.statement, 600)}`);
  if (h.services?.length) {
    out.push('Services:');
    for (const s of h.services) out.push(`- ${s.title}${s.description ? `: ${clip(s.description, 200)}` : ''}`);
  }
  if (h.process?.length) out.push(`Working process: ${h.process.map((s, i) => `${i + 1}. ${s.title}`).join(' ')}`);
  out.push(`Hire me page: ${site}/hire-me`);
  if (h.resumeVisible && profile?.resumeFile?.storageKey) out.push('A résumé is available to download on the Hire me page.');

  out.push('\n## Projects');
  if (!projects.length) out.push('No projects are published yet.');
  for (const p of projects) {
    out.push(
      [
        `- ${p.title}${p.category ? ` (${p.category})` : ''}`,
        p.description && `  About: ${clip(p.description, 400)}`,
        p.technologies?.length && `  Built with: ${list(p.technologies)}`,
        p.liveUrl && `  Live: ${p.liveUrl}`,
        p.sourceUrl && `  Source: ${p.sourceUrl}`,
        `  Page: ${site}/projects/${p.slug}`,
      ]
        .filter(Boolean)
        .join('\n'),
    );
  }

  if (certificates.length) {
    out.push('\n## Certificates');
    for (const c of certificates) {
      const by = [c.issuer && `issued by ${c.issuer}`, c.issueDate && new Date(c.issueDate).getUTCFullYear()].filter(Boolean).join(', ');
      out.push(`- ${c.title}${by ? ` (${by})` : ''}${c.credentialUrl ? ` - verify: ${c.credentialUrl}` : ''}`);
    }
    out.push(`All certificates: ${site}/certificates`);
  }

  const ebooks = products.filter((p) => p.type === 'ebook');
  const codes = products.filter((p) => p.type === 'source_code');
  out.push('\n## E-books for sale');
  if (!ebooks.length) out.push('No e-books are available right now.');
  for (const p of ebooks) out.push(productLine(p, `${site}/ebooks`));
  out.push(`All e-books: ${site}/ebooks`);

  out.push('\n## Source codes for sale');
  if (!codes.length) out.push('No source codes are available right now.');
  for (const p of codes) out.push(productLine(p, `${site}/source-codes`));
  out.push(`All source codes: ${site}/source-codes`);
  out.push('Buying: the buyer opens a product page, enters name and email, pays with Paystack, and receives a download link by email (links expire and have limited attempts).');

  if (settings.support?.enabled) {
    out.push('\n## Support the owner');
    out.push(`Visitors can send a tip at ${site}/support.${settings.support.message ? ` ${clip(settings.support.message, 300)}` : ''}`);
  }

  if (testimonials.length) {
    out.push('\n## Testimonials');
    for (const t of testimonials) out.push(`- ${t.name}${t.role || t.company ? ` (${[t.role, t.company].filter(Boolean).join(', ')})` : ''}: "${clip(t.content, 220)}"`);
  }

  return out.join('\n');
}

export async function getKnowledge() {
  if (cache.text && Date.now() - cache.at < TTL_MS) return cache.text;
  const text = await build();
  cache = { at: Date.now(), text };
  return text;
}

export const clearKnowledgeCache = () => {
  cache = { at: 0, text: '' };
};
