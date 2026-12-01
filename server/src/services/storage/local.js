import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { env } from '../../config/env.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../storage');

function resolveKey(key) {
  const full = path.resolve(root, key);
  if (!full.startsWith(root + path.sep)) throw new Error('Invalid storage key');
  return full;
}

export const localDriver = {
  name: 'local',
  root,
  async putFile(localPath, key) {
    const dest = resolveKey(key);
    await fsp.mkdir(path.dirname(dest), { recursive: true });
    await fsp.copyFile(localPath, dest);
  },
  publicUrl(key) {
    return `${env.apiUrl}/files/${key.replace(/^public\//, '')}`;
  },
  async exists(key) {
    try {
      await fsp.access(resolveKey(key));
      return true;
    } catch {
      return false;
    }
  },
  async remove(key) {
    await fsp.rm(resolveKey(key), { force: true });
  },
  /** Streams a private file to the client as an attachment. */
  async sendPrivate(res, { key, fileName }) {
    const full = resolveKey(key);
    const stat = await fsp.stat(full);
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Length', stat.size);
    res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(fileName || 'download')}`);
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    await new Promise((resolve, reject) => {
      const s = fs.createReadStream(full);
      s.on('error', reject);
      s.on('end', resolve);
      s.pipe(res);
    });
  },
};
