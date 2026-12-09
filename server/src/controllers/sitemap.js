import { asyncHandler } from '../utils/asyncHandler.js';
import { Project } from '../models/Project.js';
import { DigitalProduct } from '../models/DigitalProduct.js';
import { env } from '../config/env.js';

const STATIC = ['/', '/projects', '/testimonials', '/certificates', '/ebooks', '/support', '/hire-me', '/contact', '/source-codes'];
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

export const sitemap = asyncHandler(async (_req, res) => {
  const base = env.clientUrls[0];
  const [projects, products] = await Promise.all([Project.find({ status: 'published' }).select('slug updatedAt'), DigitalProduct.find({ status: 'published' }).select('slug type updatedAt')]);
  const urls = [
    ...STATIC.map((p) => ({ loc: base + p })),
    ...projects.map((p) => ({ loc: `${base}/projects/${p.slug}`, lastmod: p.updatedAt })),
    ...products.map((p) => ({ loc: `${base}/${p.type === 'ebook' ? 'ebooks' : 'source-codes'}/${p.slug}`, lastmod: p.updatedAt })),
  ];
  const body = urls.map((u) => `<url><loc>${esc(u.loc)}</loc>${u.lastmod ? `<lastmod>${u.lastmod.toISOString()}</lastmod>` : ''}</url>`).join('');
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${body}</urlset>`);
});
