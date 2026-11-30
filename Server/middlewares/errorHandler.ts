import type { ErrorRequestHandler } from 'express';
import env from '../config/env';
import ApiError from '../utils/ApiError';

const errorHandler: ErrorRequestHandler = (error: unknown, req, res, _next) => {
  const candidate: Error & { status?: number; statusCode?: number } = error instanceof Error
    ? error as Error & { status?: number; statusCode?: number }
    : new Error('Internal server error');
  const status = Number(candidate.status || candidate.statusCode) || 500;
  const message = status >= 500 && env.nodeEnv === 'production' && !(error instanceof ApiError)
    ? 'Internal server error'
    : candidate.message || 'Internal server error';

  if (status >= 500) console.error(`[${req.requestId || 'no-request-id'}]`, error);
  res.status(status).json({ error: { message, requestId: req.requestId || null } });
};

export default errorHandler;
