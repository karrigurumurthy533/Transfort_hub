import { recordError } from '../utils/structuredLogger.js';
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

  if (status >= 400) {
    const security = status === 401 || status === 403 || status === 429;
    void recordError(candidate, {
      eventName: security ? 'SECURITY_REQUEST_DENIED' : status >= 500 ? 'API_REQUEST_FAILED' : 'API_REQUEST_REJECTED',
      severity: security ? 'SECURITY' : status >= 500 ? 'ERROR' : 'WARNING',
      request_id: req.requestId || null,
      correlation_id: req.correlationId || null,
      user_id: req.authUser?.id || null,
      user_role: req.authUser?.role || null,
      http_method: req.method,
      http_status: status,
      request_path: req.path,
      module: 'errorHandler',
      functionName: 'errorHandler',
    });
  }

  res.status(status).json({
    error: {
      message,
      requestId: req.requestId || null,
    },
  });
};

export default errorHandler;
