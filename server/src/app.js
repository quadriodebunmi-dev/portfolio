import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import routes from './routes/index.js';
import { paystackWebhook } from './controllers/payments.js';
import { apiLimiter } from './middleware/rateLimits.js';
import { sanitizeInput } from './middleware/sanitize.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { sitemap } from './controllers/sitemap.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', env.trustProxy);

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(
    cors({
      origin(origin, cb) {
        if (!origin || env.clientUrls.includes(origin)) return cb(null, true);
        cb(null, false);
      },
      credentials: true,
    }),
  );

  // Paystack webhook: needs the exact raw bytes for signature verification, so it is mounted before express.json().
  app.post('/api/v1/payments/paystack/webhook', express.raw({ type: '*/*', limit: '1mb' }), paystackWebhook);

  app.use(express.json({ limit: '200kb' }));
  app.use(cookieParser(env.cookieSecret));
  app.use(sanitizeInput);

  app.get('/sitemap.xml', sitemap);
  app.use('/api/v1', apiLimiter, routes);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
