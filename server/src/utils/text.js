export function slugify(input = '') {
  return String(input)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function escapeHtml(s = '') {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatNaira(kobo) {
  return new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', minimumFractionDigits: 2 }).format(kobo / 100);
}

export function maskEmail(email = '') {
  const [u, d] = String(email).split('@');
  if (!d) return '';
  return `${u.slice(0, 1)}${'*'.repeat(Math.max(u.length - 1, 2))}@${d}`;
}

/** Neutralise spreadsheet formula injection in CSV exports. */
export function csvCell(v) {
  let s = v === null || v === undefined ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

export function safeFileName(name = 'file') {
  const base = String(name).split(/[\\/]/).pop().replace(/[^\w.\- ()]/g, '_').slice(0, 120);
  return base || 'file';
}
