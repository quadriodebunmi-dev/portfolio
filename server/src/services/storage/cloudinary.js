import { v2 as cloudinary } from 'cloudinary';
import { env } from '../../config/env.js';

const IMAGE_EXT = new Set(['jpg', 'jpeg', 'png', 'gif', 'webp']);
const VIDEO_EXT = new Set(['mp4', 'webm', 'mov']);

/**
 * Maps a storage key (e.g. "public/images/<uuid>.jpg", "public/media/<uuid>.mp4" or
 * "private/products/<uuid>.zip") to Cloudinary's identifiers. Images and videos keep their
 * extension as a delivery format and drop it from the public ID; other files are stored as
 * "raw" with the full key as the public ID.
 */
export function keyToAsset(key) {
  const dot = key.lastIndexOf('.');
  const ext = dot > key.lastIndexOf('/') ? key.slice(dot + 1).toLowerCase() : '';
  const isImage = IMAGE_EXT.has(ext);
  const isVideo = VIDEO_EXT.has(ext);
  const hasFormat = isImage || isVideo;
  return {
    publicId: hasFormat ? key.slice(0, dot) : key,
    resourceType: isImage ? 'image' : isVideo ? 'video' : 'raw',
    format: hasFormat ? ext : undefined,
    // Public objects are served from the CDN; everything else is "authenticated" and needs a signed URL.
    type: key.startsWith('public/') ? 'upload' : 'authenticated',
  };
}

let configured = false;
export const cld = () => {
  if (!configured) {
    const c = env.storage.cloudinary;
    cloudinary.config({ cloud_name: c.cloudName, api_key: c.apiKey, api_secret: c.apiSecret, secure: true });
    configured = true;
  }
  return cloudinary;
};

/** Short-lived signed URL for a private object (used for redirects and for server-side checks). */
export function signedDownloadUrl(key, { attachment, seconds = 120 } = {}) {
  const a = keyToAsset(key);
  return cld().utils.private_download_url(a.publicId, a.format ?? '', {
    resource_type: a.resourceType,
    type: 'authenticated',
    expires_at: Math.floor(Date.now() / 1000) + seconds,
    attachment: attachment || undefined,
  });
}

export const cloudinaryDriver = {
  name: 'cloudinary',
  async putFile(localPath, key) {
    const a = keyToAsset(key);
    await cld().uploader.upload(localPath, {
      public_id: a.publicId,
      resource_type: a.resourceType,
      type: a.type,
      overwrite: true,
      invalidate: true,
      use_filename: false,
      unique_filename: false,
    });
  },
  publicUrl(key) {
    const a = keyToAsset(key);
    return cld().url(a.publicId, { resource_type: a.resourceType, type: 'upload', secure: true, format: a.format });
  },
  async exists(key) {
    const a = keyToAsset(key);
    try {
      await cld().api.resource(a.publicId, { resource_type: a.resourceType, type: a.type });
      return true;
    } catch (err) {
      if (err?.http_code === 404 || err?.error?.http_code === 404) return false;
      throw err;
    }
  },
  async remove(key) {
    const a = keyToAsset(key);
    await cld().uploader.destroy(a.publicId, { resource_type: a.resourceType, type: a.type, invalidate: true });
  },
  /** Redirects to a signed download URL that expires in 120 seconds; the permanent URL is never exposed. */
  async sendPrivate(res, { key, fileName }) {
    const url = signedDownloadUrl(key, { attachment: fileName || 'download' });
    res.setHeader('Cache-Control', 'private, no-store');
    res.redirect(302, url);
  },
};
