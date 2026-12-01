import rateLimit from 'express-rate-limit';

const make = (windowMs, limit, message) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: { message } },
  });

export const apiLimiter = make(60_000, 300, 'Too many requests. Please slow down.');
export const loginLimiter = make(15 * 60_000, 10, 'Too many login attempts. Try again in a few minutes.');
export const resetLimiter = make(60 * 60_000, 5, 'Too many reset requests. Try again later.');
export const contactLimiter = make(60 * 60_000, 5, 'You have sent several messages recently. Please try again later.');
export const checkoutLimiter = make(10 * 60_000, 20, 'Too many checkout attempts. Please try again shortly.');
export const downloadLimiter = make(10 * 60_000, 30, 'Too many download attempts. Please try again shortly.');
export const resendLimiter = make(60 * 60_000, 5, 'Too many requests. Please try again later.');
export const chatLimiter = make(10 * 60_000, 25, 'You are sending messages too quickly. Please wait a few minutes.');
