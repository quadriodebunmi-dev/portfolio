import nodemailer from 'nodemailer';
import { env } from '../../config/env.js';

/**
 * Options for the nodemailer SMTP transport. Works with any SMTP relay, including
 * Resend (smtp.resend.com, user "resend", pass = API key), SendGrid (smtp.sendgrid.net,
 * user "apikey", pass = API key), Postmark, Amazon SES, Mailgun or a plain mail server.
 */
export function smtpOptions(smtp = env.smtp) {
  return {
    host: smtp.host,
    port: smtp.port,
    secure: smtp.port === 465, // implicit TLS on 465; STARTTLS is negotiated automatically on 587
    auth: smtp.user ? { user: smtp.user, pass: smtp.pass } : undefined,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  };
}

let transporter;
const transport = () => (transporter ||= nodemailer.createTransport(smtpOptions()));

/** Sends one email through nodemailer. Throws on failure so callers can record status and retry. */
export async function sendMail({ to, subject, html, text }) {
  if (env.emailProvider === 'console') {
    if (env.isProd) throw new Error('console email provider is disabled in production');
    console.log(`[email:console] to=${to} subject="${subject}"\n${text}\n`);
    return;
  }
  if (env.emailProvider !== 'smtp') throw new Error(`Unknown EMAIL_PROVIDER "${env.emailProvider}"`);
  await transport().sendMail({ from: env.emailFrom, to, subject, html, text });
}
