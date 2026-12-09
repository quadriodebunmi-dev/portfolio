const BASE = `${import.meta.env.VITE_API_BASE_URL || ''}/api/v1`;

const TOKEN_KEY = 'admin_token';
export const setAuthToken = (t) => {
  try {
    if (t) localStorage.setItem(TOKEN_KEY, t);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* storage unavailable */
  }
};
const getAuthToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};

let csrfToken = null;
export const setCsrfToken = (t) => {
  csrfToken = t;
};

export class ApiError extends Error {
  constructor(message, status, fields) {
    super(message);
    this.status = status;
    this.fields = fields || {};
  }
}

async function request(path, { method = 'GET', body, form } = {}) {
  const headers = {};
  let payload;
  if (form) payload = form;
  else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  if (method !== 'GET' && csrfToken) headers['X-CSRF-Token'] = csrfToken;
  const authToken = getAuthToken();
  if (authToken) headers['Authorization'] = `Bearer ${authToken}`;

  let res;
  try {
    res = await fetch(BASE + path, { method, headers, body: payload, credentials: 'include' });
  } catch {
    throw new ApiError('Could not reach the server. Check your connection and try again.', 0);
  }
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    /* non-JSON response */
  }
  if (!res.ok) throw new ApiError(data?.error?.message || 'Something went wrong. Please try again.', res.status, data?.error?.fields);
  return data;
}

const PURPOSE_BY_ENDPOINT = {
  '/admin/uploads/image': 'image',
  '/admin/uploads/media': 'media', // image or video
  '/admin/uploads/product-file': 'product-file',
  '/admin/uploads/resume': 'resume',
};

/**
 * Uploads a file straight from the browser to Cloudinary (bypassing the API body limit on serverless
 * hosts such as Vercel), then the API verifies and saves it.
 */
async function uploadFile(endpoint, file) {
  const purpose = PURPOSE_BY_ENDPOINT[endpoint];
  const sig = await request('/admin/uploads/signature', {
    method: 'POST',
    body: { purpose, fileName: file.name, fileSize: file.size },
  });

  const form = new FormData();
  form.append('file', file);
  for (const [k, v] of Object.entries(sig.params)) form.append(k, String(v));
  form.append('api_key', sig.apiKey);
  form.append('signature', sig.signature);

  let res;
  try {
    res = await fetch(`https://api.cloudinary.com/v1_1/${sig.cloudName}/${sig.resourceType}/upload`, { method: 'POST', body: form });
  } catch {
    throw new ApiError('The upload failed. Check your connection and try again.', 0);
  }
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    throw new ApiError(data?.error?.message || 'The upload failed. Please try again.', res.status);
  }
  return request('/admin/uploads/complete', { method: 'POST', body: { purpose, key: sig.key, fileName: file.name } });
}

export const api = {
  get: (p) => request(p),
  post: (p, body) => request(p, { method: 'POST', body: body ?? {} }),
  put: (p, body) => request(p, { method: 'PUT', body }),
  patch: (p, body) => request(p, { method: 'PATCH', body }),
  del: (p) => request(p, { method: 'DELETE' }),
  uploadFile,
  upload: (p, file) => {
    const form = new FormData();
    form.append('file', file);
    return request(p, { method: 'POST', form });
  },
  url: (p) => BASE + p,
};
