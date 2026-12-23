import { AsyncLocalStorage } from 'node:async_hooks';
import env from '../config/env.js';

const requestStorage = new AsyncLocalStorage();

export function runWithRequestContext(req, callback) {
  requestStorage.run(req, callback);
}

export function getLogContext(overrides = {}) {
  const req = requestStorage.getStore();
  return {
    request_id: req?.requestId || null,
    correlation_id: req?.correlationId || null,
    user_id: req?.authUser?.id || null,
    user_role: req?.authUser?.role || null,
    http_method: req?.method || null,
    http_status: req?.res?.statusCode || null,
    environment: env.nodeEnv,
    service: 'transporthub-api',
    ...overrides,
  };
}
