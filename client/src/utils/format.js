const ngn = new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 2, minimumFractionDigits: 0 });
export const formatNaira = (kobo) => ngn.format((kobo || 0) / 100);
export const koboToNaira = (kobo) => (kobo === null || kobo === undefined || kobo === '' ? '' : String(kobo / 100));
export const nairaToKobo = (text) => {
  const n = parseFloat(String(text).replace(/,/g, ''));
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : null;
};
export const formatDate = (d, opts = { year: 'numeric', month: 'short', day: 'numeric' }) => (d ? new Date(d).toLocaleDateString('en-GB', opts) : '');
export const formatDateTime = (d) => (d ? new Date(d).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) : '');
export const formatBytes = (n) => (!n ? '' : n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

export const getIn = (obj, path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);
export const setIn = (obj, path, value) => {
  const [head, ...rest] = path.split('.');
  return { ...obj, [head]: rest.length ? setIn(obj?.[head] || {}, rest.join('.'), value) : value };
};

export const DEFAULT_NAV = [
  { label: 'Home', path: '/' },
  { label: 'Projects', path: '/projects' },
  { label: 'Certificates', path: '/certificates' },
  { label: 'Testimonials', path: '/testimonials' },
  { label: 'E-books', path: '/ebooks' },
  { label: 'Source codes', path: '/source-codes' },
  { label: 'Support me', path: '/support' },
  { label: 'Contact', path: '/contact' },
  { label: 'Hire me', path: '/hire-me' },
];
