import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import multer from 'multer';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

const tmpDir = path.join(os.tmpdir(), 'portfolio-uploads');
fs.mkdirSync(tmpDir, { recursive: true });

// Allowed types: extension -> accepted MIME types + leading magic bytes.
export const RULES = {
  '.jpg': { mimes: ['image/jpeg'], magic: [[0xff, 0xd8, 0xff]], kind: 'image' },
  '.jpeg': { mimes: ['image/jpeg'], magic: [[0xff, 0xd8, 0xff]], kind: 'image' },
  '.png': { mimes: ['image/png'], magic: [[0x89, 0x50, 0x4e, 0x47]], kind: 'image' },
  '.gif': { mimes: ['image/gif'], magic: [[0x47, 0x49, 0x46, 0x38]], kind: 'image' },
  '.webp': { mimes: ['image/webp'], magic: [[0x52, 0x49, 0x46, 0x46]], kind: 'image' }, // + WEBP at offset 8
  // MP4/MOV carry the "ftyp" marker at byte 4; WebM starts with the EBML header.
  '.mp4': { mimes: ['video/mp4'], magic: [[0x66, 0x74, 0x79, 0x70]], offset: 4, kind: 'video' },
  '.mov': { mimes: ['video/quicktime'], magic: [[0x66, 0x74, 0x79, 0x70]], offset: 4, kind: 'video' },
  '.webm': { mimes: ['video/webm'], magic: [[0x1a, 0x45, 0xdf, 0xa3]], kind: 'video' },
  '.pdf': { mimes: ['application/pdf'], magic: [[0x25, 0x50, 0x44, 0x46]], kind: 'document' },
  '.epub': { mimes: ['application/epub+zip', 'application/zip'], magic: [[0x50, 0x4b, 0x03, 0x04]], kind: 'document' },
  '.zip': { mimes: ['application/zip', 'application/x-zip-compressed', 'multipart/x-zip'], magic: [[0x50, 0x4b, 0x03, 0x04]], kind: 'document' },
};

const mk = (kinds, maxBytes) =>
  multer({
    storage: multer.diskStorage({ destination: tmpDir, filename: (_r, _f, cb) => cb(null, crypto.randomUUID()) }),
    limits: { fileSize: maxBytes, files: 1 },
    fileFilter(_req, file, cb) {
      const ext = path.extname(file.originalname).toLowerCase();
      const rule = RULES[ext];
      if (!rule || !kinds.includes(rule.kind) || !rule.mimes.includes(file.mimetype)) return cb(new AppError(400, 'That file type is not allowed'));
      cb(null, true);
    },
  }).single('file');

export const imageUpload = mk(['image'], env.storage.maxImageBytes);
export const documentUpload = mk(['document'], env.storage.maxFileBytes);

/** Checks that the leading bytes of a buffer match the extension's magic number. */
export function matchesSignature(buf, ext) {
  const rule = RULES[ext];
  if (!rule) return false;
  const at = rule.offset || 0;
  const ok = rule.magic.some((m) => m.every((b, i) => buf[at + i] === b));
  if (!ok) return false;
  if (ext === '.webp') return buf.subarray(8, 12).toString('ascii') === 'WEBP';
  return true;
}

/** Checks the real file signature, not just the client-declared type. */
export function hasValidSignature(filePath, ext) {
  const fd = fs.openSync(filePath, 'r');
  try {
    const buf = Buffer.alloc(12);
    fs.readSync(fd, buf, 0, 12, 0);
    return matchesSignature(buf, ext);
  } finally {
    fs.closeSync(fd);
  }
}
