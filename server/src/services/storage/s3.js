import fs from 'node:fs';
import { S3Client, PutObjectCommand, DeleteObjectCommand, HeadObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { env } from '../../config/env.js';

const cfg = env.storage;
let client;
const s3 = () =>
  (client ||= new S3Client({
    region: cfg.region || 'auto',
    endpoint: cfg.endpoint || undefined,
    forcePathStyle: Boolean(cfg.endpoint),
    credentials: { accessKeyId: cfg.accessKey, secretAccessKey: cfg.secretKey },
  }));

export const s3Driver = {
  name: 's3',
  async putFile(localPath, key, { contentType } = {}) {
    await s3().send(
      new PutObjectCommand({
        Bucket: cfg.bucket,
        Key: key,
        Body: fs.createReadStream(localPath),
        ContentLength: fs.statSync(localPath).size,
        ContentType: contentType || 'application/octet-stream',
        CacheControl: key.startsWith('public/') ? 'public, max-age=31536000, immutable' : 'private, no-store',
      }),
    );
  },
  publicUrl(key) {
    return `${cfg.publicBaseUrl}/${key}`;
  },
  async exists(key) {
    try {
      await s3().send(new HeadObjectCommand({ Bucket: cfg.bucket, Key: key }));
      return true;
    } catch {
      return false;
    }
  },
  async remove(key) {
    await s3().send(new DeleteObjectCommand({ Bucket: cfg.bucket, Key: key }));
  },
  /** Redirects to a short-lived signed URL; the permanent object URL is never exposed. */
  async sendPrivate(res, { key, fileName }) {
    const url = await getSignedUrl(
      s3(),
      new GetObjectCommand({
        Bucket: cfg.bucket,
        Key: key,
        ResponseContentDisposition: `attachment; filename*=UTF-8''${encodeURIComponent(fileName || 'download')}`,
      }),
      { expiresIn: 120 },
    );
    res.setHeader('Cache-Control', 'private, no-store');
    res.redirect(302, url);
  },
};
