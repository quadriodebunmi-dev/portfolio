import 'dotenv/config';

const num = (v, d) => (v === undefined || v === '' || Number.isNaN(Number(v)) ? d : Number(v));
const str = (v, d = '') => (v === undefined ? d : String(v).trim());

const nodeEnv = str(process.env.NODE_ENV, 'development');
const isProd = nodeEnv === 'production';

export const env = {
  nodeEnv,
  isProd,
  port: num(process.env.PORT, 5000),
  clientUrls: str(process.env.CLIENT_URL, 'http://localhost:5173').split(',').map((s) => s.trim().replace(/\/$/, '')).filter(Boolean),
  apiUrl: str(process.env.API_URL, 'http://localhost:5000').replace(/\/$/, ''),
  trustProxy: num(process.env.TRUST_PROXY, 0),
  mongoUri: str(process.env.MONGODB_URI, 'mongodb://127.0.0.1:27017/portfolio'),
  jwtSecret: str(process.env.JWT_SECRET, isProd ? '' : 'dev-only-insecure-secret-change-me-please-0123456789'),
  cookieSecret: str(process.env.COOKIE_SECRET, 'dev-cookie-secret'),
  paystackSecretKey: str(process.env.PAYSTACK_SECRET_KEY),
  paystackPublicKey: str(process.env.PAYSTACK_PUBLIC_KEY),
  minChargeKobo: num(process.env.MIN_CHARGE_KOBO, 5000),
  emailProvider: str(process.env.EMAIL_PROVIDER, 'console'),
  emailFrom: str(process.env.EMAIL_FROM, 'Portfolio <no-reply@example.com>'),
  ownerNotifyEmail: str(process.env.OWNER_NOTIFY_EMAIL),
  smtp: {
    host: str(process.env.SMTP_HOST),
    port: num(process.env.SMTP_PORT, 587),
    user: str(process.env.SMTP_USER),
    pass: str(process.env.SMTP_PASS),
  },
  storage: {
    cloudinary: {
      cloudName: str(process.env.CLOUDINARY_CLOUD_NAME),
      apiKey: str(process.env.CLOUDINARY_API_KEY),
      apiSecret: str(process.env.CLOUDINARY_API_SECRET),
    },
    maxImageBytes: num(process.env.MAX_IMAGE_MB, 5) * 1024 * 1024,
    // Cloudinary's free plan accepts videos up to 100 MB per upload; raise this only if your plan allows it.
    maxVideoBytes: num(process.env.MAX_VIDEO_MB, 100) * 1024 * 1024,
    maxFileBytes: num(process.env.MAX_FILE_MB, 200) * 1024 * 1024,
  },
  groq: {
    apiKey: str(process.env.GROQ_API_KEY),
    model: str(process.env.GROQ_MODEL, 'llama-3.3-70b-versatile'),
    maxTokens: num(process.env.GROQ_MAX_TOKENS, 600),
  },
  downloadTtlHours: num(process.env.DOWNLOAD_LINK_TTL_HOURS, 48),
  downloadMaxAttempts: num(process.env.DOWNLOAD_MAX_ATTEMPTS, 5),
  adminEmail: str(process.env.ADMIN_EMAIL),
  adminInitialPassword: str(process.env.ADMIN_INITIAL_PASSWORD),
};

export function assertProductionConfig() {
  if (!isProd) return;
  const problems = [];
  if (env.jwtSecret.length < 32) problems.push('JWT_SECRET must be at least 32 characters');
  if (!env.paystackSecretKey) problems.push('PAYSTACK_SECRET_KEY is required');
  if (env.emailProvider === 'console') problems.push('EMAIL_PROVIDER=console is not allowed in production');
  if (env.emailProvider === 'smtp' && (!env.smtp.host || !env.emailFrom))
    problems.push('SMTP_HOST and EMAIL_FROM are required when EMAIL_PROVIDER=smtp');
  if (!env.storage.cloudinary.cloudName || !env.storage.cloudinary.apiKey || !env.storage.cloudinary.apiSecret)
    problems.push('CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET are required');
  if (problems.length) throw new Error(`Invalid production configuration:\n- ${problems.join('\n- ')}`);
}
