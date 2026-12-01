import { env } from '../../config/env.js';
import { escapeHtml as h, formatNaira } from '../../utils/text.js';

const shell = (title, body) => `<!doctype html><html><body style="margin:0;background:#F6F5F8;font-family:Arial,Helvetica,sans-serif;color:#171717">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="560" cellspacing="0" cellpadding="0" style="max-width:560px;background:#fff;border:1px solid #e6e4ea;border-radius:8px">
<tr><td style="padding:32px"><h1 style="margin:0 0 16px;font-size:22px;color:#680202">${h(title)}</h1>${body}</td></tr></table>
<p style="font-size:12px;color:#777;margin:16px 0 0">You received this email because of a purchase or payment made on ${h(new URL(env.clientUrls[0]).host)}.</p>
</td></tr></table></body></html>`;

export function purchaseEmail({ buyerName, reference, items, ttlHours, maxDownloads, requestLinkUrl }) {
  const rows = items
    .map(
      (i) => `<p style="margin:0 0 12px"><strong>${h(i.title)}</strong><br>
<a href="${h(i.url)}" style="display:inline-block;margin-top:6px;background:#680202;color:#fff;text-decoration:none;padding:10px 16px;border-radius:4px">Download</a></p>`,
    )
    .join('');
  const html = shell(
    'Your download is ready',
    `<p>Hi ${h(buyerName)}, thank you for your purchase.</p>
<p style="color:#777;font-size:14px">Order reference: ${h(reference)}</p>${rows}
<p style="font-size:14px">Download links expire after ${ttlHours} hours and work up to ${maxDownloads} times. If a link expires, you can <a href="${h(requestLinkUrl)}" style="color:#680202">request a new one</a>.</p>`,
  );
  const text = `Hi ${buyerName}, thank you for your purchase.\nOrder reference: ${reference}\n\n${items
    .map((i) => `${i.title}: ${i.url}`)
    .join('\n')}\n\nLinks expire after ${ttlHours} hours and work up to ${maxDownloads} times. Request a new link: ${requestLinkUrl}`;
  return { subject: `Your download: ${items.map((i) => i.title).join(', ').slice(0, 80)}`, html, text };
}

// Support payments never include a download link.
export function supportThankYouEmail({ supporterName, amount, showAmount = true }) {
  const amt = showAmount ? ` Your support of ${h(formatNaira(amount))} means a lot.` : '';
  const html = shell('Thank you for your support', `<p>Hi ${h(supporterName)},</p><p>Your payment was received.${amt}</p><p>It helps me keep building and sharing what I learn.</p>`);
  const text = `Hi ${supporterName},\n\nYour payment was received.${showAmount ? ` Your support of ${formatNaira(amount)} means a lot.` : ''}\n\nIt helps me keep building and sharing what I learn.`;
  return { subject: 'Thank you for your support', html, text };
}

export function passwordResetEmail({ url }) {
  const html = shell('Reset your admin password', `<p>Use the button below to choose a new password. The link expires in 30 minutes.</p><p><a href="${h(url)}" style="display:inline-block;background:#680202;color:#fff;text-decoration:none;padding:10px 16px;border-radius:4px">Reset password</a></p><p style="font-size:14px;color:#777">If you did not request this, you can ignore this email.</p>`);
  return { subject: 'Reset your admin password', html, text: `Reset your admin password (expires in 30 minutes): ${url}` };
}

export function contactNotificationEmail({ name, email, subject, message }) {
  const html = shell('New contact message', `<p><strong>${h(name)}</strong> (${h(email)})</p><p><strong>${h(subject)}</strong></p><p style="white-space:pre-wrap">${h(message)}</p>`);
  return { subject: `New message: ${subject}`.slice(0, 120), html, text: `${name} <${email}>\n${subject}\n\n${message}` };
}
