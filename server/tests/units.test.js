import './helpers.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { slugify, csvCell, safeFileName, maskEmail } from '../src/utils/text.js';
import { TOKEN_RE, randomToken, sha256, makeReference } from '../src/utils/tokens.js';
import { purchaseEmail, supportThankYouEmail } from '../src/services/email/templates.js';
import { hasValidSignature } from '../src/middleware/upload.js';
import { effectivePrice } from '../src/models/DigitalProduct.js';
import { productSchema, settingsSchema, certificateSchema } from '../src/validators/index.js';

test('email: purchase emails include download links, support emails never do', () => {
  const buy = purchaseEmail({ buyerName: 'Ada', reference: 'ORD-1', items: [{ title: 'Book', url: 'https://api.test/api/v1/downloads/tok' }], ttlHours: 48, maxDownloads: 5, requestLinkUrl: 'https://site.test/checkout/status?reference=ORD-1' });
  assert.match(buy.html, /downloads\/tok/);
  assert.match(buy.text, /expire after 48 hours/);
  const sup = supportThankYouEmail({ supporterName: 'Ada', amount: 500000 });
  assert.doesNotMatch(sup.html + sup.text, /download|https?:\/\//i);
  assert.match(sup.text, /₦5,000\.00|NGN/);
});

test('email: user-provided text is HTML-escaped', () => {
  const m = purchaseEmail({ buyerName: '<script>alert(1)</script>', reference: 'R', items: [{ title: '<b>x</b>', url: 'https://a.test/x' }], ttlHours: 1, maxDownloads: 1, requestLinkUrl: 'https://a.test' });
  assert.doesNotMatch(m.html, /<script>/);
});

test('download tokens: 256-bit, URL-safe and stored only as hashes', () => {
  const t = randomToken(32);
  assert.match(t, TOKEN_RE);
  assert.notEqual(sha256(t), t);
  assert.equal(sha256(t).length, 64);
  assert.notEqual(randomToken(32), t);
});

test('references are unique and prefixed', () => {
  const a = makeReference('ORD');
  assert.match(a, /^ORD-/);
  assert.notEqual(a, makeReference('ORD'));
});

test('pricing: discount applies only when lower than price', () => {
  assert.equal(effectivePrice({ price: 500000, discountPrice: 300000 }), 300000);
  assert.equal(effectivePrice({ price: 500000, discountPrice: 600000 }), 500000);
  assert.equal(effectivePrice({ price: 500000 }), 500000);
});

test('product validation: integer kobo, minimum price, discount below price', () => {
  const base = { title: 'T', price: 500000 };
  assert.ok(productSchema.safeParse(base).success);
  assert.equal(productSchema.safeParse({ ...base, price: 12.5 }).success, false);
  assert.equal(productSchema.safeParse({ ...base, price: 10 }).success, false);
  assert.equal(productSchema.safeParse({ ...base, discountPrice: 500000 }).success, false);
});

test('settings validation: support suggested amounts must be whole kobo above the minimum charge', () => {
  const s = { site: { title: 'x', description: '', keywords: '', navLinks: [], footerLinks: [], banner: { enabled: false, text: '' } }, support: { enabled: true, message: '', suggestedAmounts: [100], allowCustom: true, minAmount: 5000, maxAmount: 10000000 }, hireMe: { statement: '', services: [], process: [], availability: 'available', availabilityNote: '', resumeVisible: false }, contact: { pageText: '', phone: '', location: '' } };
  assert.equal(settingsSchema.safeParse(s).success, false);
  s.support.suggestedAmounts = [100000];
  assert.ok(settingsSchema.safeParse(s).success);
});

test('uploads: file signatures must match the extension', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sig-'));
  const write = (name, bytes) => { const p = path.join(dir, name); fs.writeFileSync(p, Buffer.from(bytes)); return p; };
  assert.equal(hasValidSignature(write('a.pdf', [0x25, 0x50, 0x44, 0x46, 0x2d, 1, 2, 3, 4, 5, 6, 7]), '.pdf'), true);
  assert.equal(hasValidSignature(write('b.pdf', [0x4d, 0x5a, 0x90, 0, 3, 0, 0, 0, 4, 0, 0, 0]), '.pdf'), false); // EXE renamed to .pdf
  assert.equal(hasValidSignature(write('c.zip', [0x50, 0x4b, 3, 4, 0, 0, 0, 0, 0, 0, 0, 0]), '.zip'), true);
  assert.equal(hasValidSignature(write('d.png', [0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0, 0, 0, 0, 0]), '.png'), true);
  // Videos: MP4/MOV have "ftyp" at byte 4, WebM starts with the EBML header.
  assert.equal(hasValidSignature(write('f.mp4', [0, 0, 0, 0x20, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d]), '.mp4'), true);
  assert.equal(hasValidSignature(write('g.mov', [0, 0, 0, 0x14, 0x66, 0x74, 0x79, 0x70, 0x71, 0x74, 0x20, 0x20]), '.mov'), true);
  assert.equal(hasValidSignature(write('h.webm', [0x1a, 0x45, 0xdf, 0xa3, 0, 0, 0, 0, 0, 0, 0, 0]), '.webm'), true);
  assert.equal(hasValidSignature(write('i.mp4', [0x4d, 0x5a, 0x90, 0, 3, 0, 0, 0, 4, 0, 0, 0]), '.mp4'), false); // EXE renamed to .mp4
  assert.equal(hasValidSignature(write('j.webm', [0, 0, 0, 0x20, 0x66, 0x74, 0x79, 0x70, 0, 0, 0, 0]), '.webm'), false); // MP4 renamed to .webm
  assert.equal(hasValidSignature(write('e.php', [0x3c, 0x3f, 0x70, 0x68, 0x70, 0, 0, 0, 0, 0, 0, 0]), '.php'), false);
});

test('text helpers', () => {
  assert.equal(slugify('Héllo, Wörld! 2026'), 'hello-world-2026');
  assert.equal(csvCell('=HYPERLINK("x")'), `"'=HYPERLINK(""x"")"`);
  assert.equal(safeFileName('../../etc/passwd'), 'passwd');
  assert.equal(maskEmail('ada@example.com'), 'a**@example.com');
});

test('certificate validation: title is required, dates and links are checked', () => {
  assert.equal(certificateSchema.safeParse({ title: '' }).success, false);
  assert.ok(certificateSchema.safeParse({ title: 'AWS Cloud Practitioner', issuer: 'Amazon', issueDate: '2025-03-01', credentialUrl: 'https://example.com/verify/1', skills: ['AWS'] }).success);
  assert.equal(certificateSchema.safeParse({ title: 'X', credentialUrl: 'javascript:alert(1)' }).success, false);
});

test('layout validation: column counts must be whole numbers within each screen size\'s range', () => {
  const g = { mobile: 1, tablet: 2, desktop: 3 };
  const base = { site: { title: 'x', description: '', keywords: '', navLinks: [], footerLinks: [], banner: { enabled: false, text: '' } }, support: { enabled: true, message: '', suggestedAmounts: [100000], allowCustom: true, minAmount: 5000, maxAmount: 10000000 }, hireMe: { statement: '', services: [], process: [], availability: 'available', availabilityNote: '', resumeVisible: false }, contact: { pageText: '', phone: '', location: '' } };
  const layout = (desktop) => ({ projects: { ...g, desktop }, ebooks: g, sourceCodes: g, certificates: g, testimonials: g });
  assert.ok(settingsSchema.safeParse({ ...base, layout: layout('4') }).success); // form selects send strings
  assert.equal(settingsSchema.safeParse({ ...base, layout: layout(5) }).success, false);
  assert.equal(settingsSchema.safeParse({ ...base, layout: layout(0) }).success, false);
  assert.ok(settingsSchema.safeParse(base).success); // layout is optional
});
