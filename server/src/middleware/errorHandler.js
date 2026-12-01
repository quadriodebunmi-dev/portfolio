import { ZodError } from 'zod';
import { AppError } from '../utils/AppError.js';
import { env } from '../config/env.js';

export function notFound(req, res) {
  res.status(404).json({ error: { message: 'Not found' } });
}

export function errorHandler(err, req, res, _next) {
  if (err instanceof ZodError) {
    const fields = {};
    for (const i of err.issues) fields[i.path.join('.') || '_'] = i.message;
    return res.status(400).json({ error: { message: 'Please check the highlighted fields', fields } });
  }
  if (err instanceof AppError) {
    return res.status(err.status).json({ error: { message: err.message, code: err.code } });
  }
  if (err?.name === 'ValidationError') return res.status(400).json({ error: { message: 'Invalid data' } });
  if (err?.name === 'CastError') return res.status(400).json({ error: { message: 'Invalid identifier' } });
  if (err?.code === 11000) return res.status(409).json({ error: { message: 'That value is already in use' } });
  if (err?.name === 'MulterError') {
    const message = err.code === 'LIMIT_FILE_SIZE' ? 'File is too large' : 'Upload failed';
    return res.status(400).json({ error: { message } });
  }
  if (err?.type === 'entity.too.large') return res.status(413).json({ error: { message: 'Request is too large' } });
  if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: { message: 'Malformed JSON' } });
  console.error('[error]', req.method, req.originalUrl, env.isProd ? err?.message : err);
  res.status(500).json({ error: { message: 'Something went wrong. Please try again.' } });
}
