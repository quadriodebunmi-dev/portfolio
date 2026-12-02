import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { Admin } from '../models/Admin.js';
import { audit } from '../models/AuditLog.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { randomToken, sha256 } from '../utils/tokens.js';
import { sendMail } from '../services/email/index.js';
import { passwordResetEmail } from '../services/email/templates.js';
import { SESSION_COOKIE } from '../middleware/auth.js';

const SESSION_HOURS = 8;
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 12);

const cookieOptions = () => ({
  httpOnly: true,
  secure: env.isProd,
  sameSite: 'lax',
  path: '/',
  maxAge: SESSION_HOURS * 3600_000,
});

function startSession(res, admin) {
  const csrf = randomToken(24);
  const token = jwt.sign({ sub: String(admin._id), csrf }, env.jwtSecret, { algorithm: 'HS256', expiresIn: `${SESSION_HOURS}h` });
  res.cookie(SESSION_COOKIE, token, cookieOptions());
  return { csrf, token };
}

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const admin = await Admin.findOne({ email }).select('+passwordHash');
  if (admin?.lockUntil && admin.lockUntil > new Date()) throw new AppError(429, 'Too many failed attempts. Try again later.');
  const ok = await bcrypt.compare(password, admin?.passwordHash || DUMMY_HASH);
  if (!admin || !admin.isActive || !ok) {
    if (admin) {
      const failed = (admin.failedLogins || 0) + 1;
      await Admin.updateOne({ _id: admin._id }, { $set: { failedLogins: failed >= 5 ? 0 : failed, lockUntil: failed >= 5 ? new Date(Date.now() + 15 * 60_000) : undefined } });
    }
    await audit(req, 'login_failed', 'auth', admin?._id, { email });
    throw new AppError(401, 'Incorrect email or password');
  }
  await Admin.updateOne({ _id: admin._id }, { $set: { failedLogins: 0, lastLoginAt: new Date() }, $unset: { lockUntil: '' } });
  const { csrf, token } = startSession(res, admin);
  req.admin = admin;
  await audit(req, 'login', 'auth', admin._id);
  res.json({ admin: { id: admin._id, email: admin.email, role: admin.role }, csrfToken: csrf, token });
});

export const logout = asyncHandler(async (req, res) => {
  res.clearCookie(SESSION_COOKIE, { ...cookieOptions(), maxAge: undefined });
  await audit(req, 'logout', 'auth', req.admin._id);
  res.json({ ok: true });
});

export const me = asyncHandler(async (req, res) => {
  res.json({ admin: { id: req.admin._id, email: req.admin.email, role: req.admin.role }, csrfToken: req.csrfToken });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const admin = await Admin.findOne({ email: req.body.email, isActive: true });
  if (admin) {
    const raw = randomToken(32);
    await Admin.updateOne({ _id: admin._id }, { $set: { resetTokenHash: sha256(raw), resetExpires: new Date(Date.now() + 30 * 60_000) } });
    const url = `${env.clientUrls[0]}/admin/reset-password?token=${raw}`;
    sendMail({ to: admin.email, ...passwordResetEmail({ url }) }).catch((e) => console.error('[auth] reset email failed', e.message));
    await audit({ ...req, admin }, 'password_reset_requested', 'auth', admin._id);
  }
  res.json({ ok: true, message: 'If that email belongs to an administrator, a reset link has been sent.' });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  const admin = await Admin.findOne({ resetTokenHash: sha256(token), resetExpires: { $gt: new Date() } }).select('+resetTokenHash +resetExpires');
  if (!admin) throw new AppError(400, 'This reset link is invalid or has expired');
  admin.passwordHash = await bcrypt.hash(password, 12);
  admin.resetTokenHash = undefined;
  admin.resetExpires = undefined;
  admin.failedLogins = 0;
  admin.lockUntil = undefined;
  await admin.save();
  await audit({ ...req, admin }, 'password_reset', 'auth', admin._id);
  res.json({ ok: true });
});
