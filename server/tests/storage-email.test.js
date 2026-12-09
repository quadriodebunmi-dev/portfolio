import './helpers.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { keyToAsset } from '../src/services/storage/cloudinary.js';
import { smtpOptions } from '../src/services/email/index.js';

test('cloudinary: public images drop the extension from the public ID and keep it as format', () => {
  assert.deepEqual(keyToAsset('public/images/abc.JPG'), { publicId: 'public/images/abc', resourceType: 'image', format: 'jpg', type: 'upload' });
});

test('cloudinary: public videos are stored as "video" resources with the extension kept as format', () => {
  assert.deepEqual(keyToAsset('public/media/abc.MP4'), { publicId: 'public/media/abc', resourceType: 'video', format: 'mp4', type: 'upload' });
  assert.equal(keyToAsset('public/media/abc.webm').resourceType, 'video');
  assert.equal(keyToAsset('public/media/abc.mov').resourceType, 'video');
});

test('cloudinary: private documents are raw, authenticated and keep their full key', () => {
  assert.deepEqual(keyToAsset('private/products/book.epub'), { publicId: 'private/products/book.epub', resourceType: 'raw', format: undefined, type: 'authenticated' });
});

test('smtp: port 465 uses implicit TLS, 587 uses STARTTLS, auth only when a user is set', () => {
  const implicit = smtpOptions({ host: 'smtp.example.com', port: 465, user: 'u', pass: 'p' });
  assert.equal(implicit.secure, true);
  assert.deepEqual(implicit.auth, { user: 'u', pass: 'p' });
  const starttls = smtpOptions({ host: 'smtp.example.com', port: 587, user: '', pass: '' });
  assert.equal(starttls.secure, false);
  assert.equal(starttls.auth, undefined);
});
