import mongoose from 'mongoose';
import env from '../config/env.js';
import { ErrorLog } from '../models/index.js';
import ApiError from '../utils/ApiError.js';

const errorHandler = (error, req, res, _next) => {
  const candidate = error instanceof Error ? error : new Error('Internal server error');
  let status = Number(candidate.status || candidate.statusCode) || 500;

  if (!(error instanceof ApiError) && (error?.name === 'ValidationError' || error?.name === 'CastError')) {
    status = 400;
  }

  const message =
    status >= 500 && env.nodeEnv === 'production' && !(error instanceof ApiError)
      ? 'Internal server error'
      : candidate.message || 'Internal server error';

  if (status >= 500) {
    console.error(`[${req.requestId || 'no-request-id'}]`, error);
    if (mongoose.connection.readyState === 1) {
      void ErrorLog.create({
        request_id: req.requestId || null,
        user_id: req.authUser?.id || null,
        user_model: req.authUser?.role === 'driver' ? 'Driver' : 'User',
        method: req.method,
        request_path: req.originalUrl,
        status_code: status,
        message: candidate.message || 'Internal server error',
        stack_trace: candidate.stack || null,
      }).catch(() => undefined);
    }
  }

  res.status(status).json({
    error: {
      message,
      requestId: req.requestId || null,
    },
  });
};

export default errorHandler;
