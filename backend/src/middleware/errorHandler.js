import { ZodError } from 'zod';
import { AppError } from '../utils/errors.js';

export function notFound(_req, _res, next) {
  next(new AppError(404, 'A kért végpont nem található.', 'NOT_FOUND'));
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: err.issues.map((i) => i.message).join(' '),
      code: 'VALIDATION_ERROR',
      details: err.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
    });
  }
  if (err instanceof AppError) {
    return res.status(err.status).json({ error: err.message, code: err.code });
  }
  // body-parser hibák (pl. hibás JSON)
  if (err.status && err.status < 500) {
    return res.status(err.status).json({ error: 'Hibás kérés.', code: 'BAD_REQUEST' });
  }
  console.error(err);
  res.status(500).json({ error: 'Szerverhiba történt.', code: 'INTERNAL_ERROR' });
}
