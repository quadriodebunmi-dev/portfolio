// Creates the first administrator (never via a public endpoint) and seeds clearly-marked placeholder content.
// Usage: ADMIN_EMAIL=you@example.com ADMIN_INITIAL_PASSWORD='a-long-passphrase' npm run seed
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { connectDb } from '../config/db.js';
import { Admin } from '../models/Admin.js';
import { Tool } from '../models/Tool.js';
import { Profile } from '../models/Profile.js';
import { SiteSettings } from '../models/SiteSettings.js';

const icon = (n, v = 'original') => `https://cdn.jsdelivr.net/gh/devicons/devicon@v2.16.0/icons/${n}/${n}-${v}.svg`;
const TOOLS = [
  ['JavaScript', icon('javascript')],
  ['TypeScript', icon('typescript')],
  ['React', icon('react')],
  ['Node.js', icon('nodejs')],
  ['Express', icon('express', 'original')],
  ['Python', icon('python')],
  ['MongoDB', icon('mongodb')],
  ['Git', icon('git')],
  ['GitHub', icon('github')],
  ['Docker', icon('docker')],
];

await connectDb();

if (!env.adminEmail || env.adminInitialPassword.length < 12) {
  console.error('Set ADMIN_EMAIL and ADMIN_INITIAL_PASSWORD (at least 12 characters) to create the administrator.');
} else if (await Admin.exists({ email: env.adminEmail.toLowerCase() })) {
  console.log(`[seed] administrator ${env.adminEmail} already exists - leaving it unchanged`);
} else {
  await Admin.create({ email: env.adminEmail, passwordHash: await bcrypt.hash(env.adminInitialPassword, 12) });
  console.log(`[seed] administrator ${env.adminEmail} created. Sign in at /admin/login and change the password via "Forgot password" if needed.`);
}

if (!(await Tool.countDocuments())) {
  await Tool.insertMany(TOOLS.map(([name, logo], i) => ({ name, logo, sortOrder: i })));
  console.log('[seed] tools added');
}
if (!(await Profile.exists({ key: 'main' }))) {
  await Profile.create({
    key: 'main',
    name: 'Your Name',
    title: 'Software developer and startup builder',
    shortBio: 'Placeholder: replace this with a short introduction from the admin dashboard (Profile).',
    bio: 'Placeholder biography. Edit it from the admin dashboard.',
    contactEmail: '',
    socialLinks: [],
  });
}
if (!(await SiteSettings.exists({ key: 'main' }))) {
  await SiteSettings.create({
    key: 'main',
    site: { title: 'Your Name - Software developer', description: 'Placeholder site description. Edit it in Site settings.' },
    support: { message: 'Placeholder: explain what support helps you do.' },
    hireMe: { statement: 'Placeholder: describe the services you offer.', services: [], process: [], availability: 'available' },
    contact: { pageText: 'Placeholder: tell visitors how and when you reply.' },
  });
}
await mongoose.disconnect();
