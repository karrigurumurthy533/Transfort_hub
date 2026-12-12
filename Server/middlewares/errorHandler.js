import mongoose from 'mongoose';
import env from '../config/env.js';
import { ErrorLog } from '../models/index.js';
import ApiError from '../utils/ApiError.js';

const errorHandler = (error, req, res, _next) => {
  let candidate = error;
  if (!(candidate instanceof Error)) {
    const message =
      typeof candidate === 'string'
        ? candidate
        : typeof candidate?.message === 'string'
          ? candidate.message
          : `Non-Error rejection (${candidate === null ? 'null' : typeof candidate})`;
    const normalized = new Error(message);
    if (candidate && typeof candidate === 'object') {
      if (typeof candidate.name === 'string') normalized.name = candidate.name;
      if (typeof candidate.stack === 'string') normalized.stack = candidate.stack;
      if (candidate.status !== undefined) normalized.status = candidate.status;
      if (candidate.statusCode !== undefined) normalized.statusCode = candidate.statusCode;
      if (candidate.code !== undefined) normalized.code = candidate.code;
    }
    candidate = normalized;
  }
  let status = Number(candidate.status || candidate.statusCode) || 500;

  if (!(candidate instanceof ApiError) && (candidate.name === 'ValidationError' || candidate.name === 'CastError')) {
    status = 400;
  }

  const message =
    status >= 500 && env.nodeEnv === 'production' && !(candidate instanceof ApiError)
      ? 'Internal server error'
      : candidate.message || 'Internal server error';

  const isRegistrationOrLogin = /^\/api\/v1\/(?:driver\/(?:register|sendDriverLoginOtp|verifyDriverOtp)|user\/signin)\/?$/.test(req.path || '');
  if (status >= 500 || isRegistrationOrLogin) {
    console.error(`[${req.requestId || 'no-request-id'}]`, candidate);
    if (mongoose.connection.readyState === 1) {
      void ErrorLog.create({
        request_id: req.requestId || null,
        user_id: req.authUser?.id || null,
        user_model: req.authUser?.role === 'driver' ? 'Driver' : 'Admin',
        method: req.method,
        request_path: req.path,
        status_code: status,
        message: candidate.message || 'Internal server error',
        stack_trace: candidate.stack || null,
      }).catch((logError) => {
        console.error(`[${req.requestId || 'no-request-id'}] Failed to store API error log:`, logError);
      });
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
