import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { Admin } from '../models/Admin.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { safeEqual } from '../utils/tokens.js';

export const SESSION_COOKIE = 'admin_session';
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export const requireAdmin = asyncHandler(async (req, _res, next) => {
  const header = req.get('authorization') || '';
  const bearer = header.startsWith('Bearer ') ? header.slice(7) : null;
  const token = bearer || req.cookies?.[SESSION_COOKIE];
  if (!token) throw new AppError(401, 'Please sign in');
  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    throw new AppError(401, 'Your session has expired. Please sign in again.');
  }
  const admin = await Admin.findById(payload.sub);
  if (!admin || !admin.isActive) throw new AppError(401, 'Please sign in');
  // CSRF: the token is bound to the session JWT and must be echoed in a header on state-changing requests.
  // Bearer-token requests are not sent automatically by the browser, so the CSRF check only applies to cookie sessions.
  if (!bearer && !SAFE_METHODS.has(req.method) && !safeEqual(req.get('x-csrf-token') || '', payload.csrf || '')) {
    throw new AppError(403, 'Security check failed. Refresh the page and try again.');
  }
  req.admin = admin;
  req.csrfToken = payload.csrf;
  next();
});

export const requireRole = (...roles) => (req, _res, next) =>
  roles.includes(req.admin?.role) ? next() : next(new AppError(403, 'You do not have permission to do that'));
