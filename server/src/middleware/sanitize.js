// Strips MongoDB operator keys ($where, $ne ...) and dotted keys from user input to prevent NoSQL injection.
function clean(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(clean);
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (k.startsWith('$') || k.includes('.')) continue;
    out[k] = clean(v);
  }
  return out;
}

export function sanitizeInput(req, _res, next) {
  if (req.body) req.body = clean(req.body);
  if (req.params) req.params = clean(req.params);
  if (req.query) {
    const q = clean(req.query);
    Object.defineProperty(req, 'query', { value: q, writable: true, configurable: true });
  }
  next();
}
