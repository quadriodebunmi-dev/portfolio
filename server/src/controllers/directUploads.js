import path from 'node:path';
import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { safeFileName } from '../utils/text.js';
import { audit } from '../models/AuditLog.js';
import { matchesSignature } from '../middleware/upload.js';
import { storage } from '../services/storage/index.js';
import { keyToAsset, cld, signedDownloadUrl } from '../services/storage/cloudinary.js';
import { getProfileDoc } from './public.js';

/**
 * Direct-to-Cloudinary uploads. The browser sends the file straight to Cloudinary using a
 * signature issued here, so the file never passes through the API (Vercel rejects request
 * bodies over ~4.5 MB). The browser then calls /uploads/complete, where the server verifies
 * the stored object and saves the record.
 */
const mkPurpose = (folder, exts, maxBytes) => ({
  folder,
  exts,
  maxBytes,
  keyRe: new RegExp(`^${folder}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\.(${exts.map((e) => e.slice(1)).join('|')})$`),
});

const IMAGE_EXTS = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
const VIDEO_EXTS = ['.mp4', '.webm', '.mov'];
const isVideoExt = (ext) => VIDEO_EXTS.includes(ext);

// maxBytes takes the file extension so one purpose can allow different limits for images and videos.
const PURPOSES = {
  image: mkPurpose('public/images', IMAGE_EXTS, () => env.storage.maxImageBytes),
  // Images or videos: used by every field where a picture can be uploaded (covers, galleries, avatars...).
  media: mkPurpose('public/media', [...IMAGE_EXTS, ...VIDEO_EXTS], (ext) => (isVideoExt(ext) ? env.storage.maxVideoBytes : env.storage.maxImageBytes)),
  'product-file': mkPurpose('private/products', ['.pdf', '.epub', '.zip'], () => env.storage.maxFileBytes),
  resume: mkPurpose('private/resume', ['.pdf'], () => env.storage.maxFileBytes),
};

const purposeOf = (purpose) => PURPOSES[purpose] ?? (() => { throw new AppError(400, 'Unknown upload type'); })();

/** Step 1: issue a signed upload for a server-chosen storage key. */
export const uploadSignature = asyncHandler(async (req, res) => {
  const p = purposeOf(req.body?.purpose);
  const ext = path.extname(String(req.body?.fileName || '')).toLowerCase();
  if (!p.exts.includes(ext)) throw new AppError(400, 'That file type is not allowed');
  const size = Number(req.body?.fileSize);
  if (Number.isFinite(size) && size > p.maxBytes(ext)) throw new AppError(400, `File is too large (max ${Math.floor(p.maxBytes(ext) / 1048576)} MB)`);

  const key = `${p.folder}/${crypto.randomUUID()}${ext}`;
  const { publicId, type, resourceType } = keyToAsset(key);
  const timestamp = Math.floor(Date.now() / 1000);
  const params = { public_id: publicId, timestamp, type };
  const c = env.storage.cloudinary;
  res.json({
    mode: 'direct',
    key,
    cloudName: c.cloudName,
    apiKey: c.apiKey,
    resourceType,
    params,
    signature: cld().utils.api_sign_request(params, c.apiSecret),
  });
});

async function fetchResource(asset) {
  try {
    return await cld().api.resource(asset.publicId, { resource_type: asset.resourceType, type: asset.type });
  } catch (err) {
    if (err?.http_code === 404 || err?.error?.http_code === 404) return null;
    throw err;
  }
}

/** Reads the first 12 bytes of the stored object so the real file signature can be checked. */
async function readHead(key, asset) {
  const url = asset.type === 'upload' ? storage.publicUrl(key) : signedDownloadUrl(key, { seconds: 60 });
  const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!res.ok || !res.body) throw new AppError(400, 'Could not verify the uploaded file. Please try again.');
  const reader = res.body.getReader();
  const chunks = [];
  let len = 0;
  try {
    while (len < 12) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(Buffer.from(value));
      len += value.length;
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
  return Buffer.concat(chunks);
}

/** Step 2: verify the object Cloudinary now holds, then save the record exactly as the multipart endpoints did. */
export const completeUpload = asyncHandler(async (req, res) => {
  const { purpose, key, fileName } = req.body ?? {};
  const p = purposeOf(purpose);
  if (typeof key !== 'string' || !p.keyRe.test(key)) throw new AppError(400, 'Invalid file reference');

  const ext = path.extname(key).toLowerCase();
  const asset = keyToAsset(key);
  const info = await fetchResource(asset);
  if (!info) throw new AppError(400, 'The upload did not finish. Please try again.');

  const discard = () => cld().uploader.destroy(asset.publicId, { resource_type: asset.resourceType, type: asset.type, invalidate: true }).catch(() => {});
  const bytes = Number(info.bytes) || 0;
  if (bytes <= 0) { await discard(); throw new AppError(400, 'The uploaded file is empty'); }
  if (bytes > p.maxBytes(ext)) { await discard(); throw new AppError(400, 'File is too large'); }

  const head = await readHead(key, asset);
  if (!matchesSignature(head, ext)) { await discard(); throw new AppError(400, 'The file contents do not match its type'); }

  const name = safeFileName(String(fileName || key));
  if (purpose === 'image') {
    await audit(req, 'upload', 'image', key);
    return res.status(201).json({ url: storage.publicUrl(key), key });
  }
  if (purpose === 'media') {
    await audit(req, 'upload', isVideoExt(ext) ? 'video' : 'image', key);
    return res.status(201).json({ url: storage.publicUrl(key), key, type: isVideoExt(ext) ? 'video' : 'image' });
  }
  if (purpose === 'product-file') {
    await audit(req, 'upload', 'product_file', key, { fileName: name });
    return res.status(201).json({ fileStorageKey: key, fileName: name, fileSize: bytes });
  }
  // resume
  const doc = await getProfileDoc();
  const old = doc.resumeFile?.storageKey;
  doc.resumeFile = { storageKey: key, fileName: name, fileSize: bytes };
  await doc.save();
  if (old) storage.remove(old).catch(() => {});
  await audit(req, 'upload', 'resume', key);
  res.status(201).json({ resumeFile: { fileName: name, fileSize: bytes } });
});
