import { randomUUID } from 'node:crypto';
import env from '../config/env.js';
import { AccessLog, ApplicationLog, ErrorLog } from '../models/index.js';
import { getLogContext } from './logContext.js';
import { sanitizeLogData, sanitizeRequestPath } from './logSanitizer.js';

export const LOG_SEVERITIES = Object.freeze(['SUCCESS', 'INFO', 'DEBUG', 'WARNING', 'ERROR', 'CRITICAL', 'SECURITY']);

function normalizeSeverity(severity) {
  return LOG_SEVERITIES.includes(severity) ? severity : 'INFO';
}

function buildEntry({ eventName, severity, message, error, metadata = {}, module, functionName, context = {} }) {
  const request = getLogContext(context);
  return {
    log_id: randomUUID(),
    event_name: String(eventName || 'APPLICATION_EVENT').slice(0, 160),
    severity: normalizeSeverity(severity),
    service: request.service,
    environment: request.environment,
    message: String(sanitizeLogData(message || error?.message || eventName || 'Application event')).slice(0, 4000),
    error_code: error?.code === undefined ? null : String(error.code).slice(0, 120),
    stack_trace: error instanceof Error ? sanitizeLogData(error.stack) : null,
    request_id: request.request_id,
    correlation_id: request.correlation_id,
    user_id: request.user_id,
    user_role: request.user_role,
    http_method: request.http_method,
    http_status: request.http_status,
    module: module ? String(module).slice(0, 160) : null,
    function_name: functionName ? String(functionName).slice(0, 160) : null,
    metadata: sanitizeLogData(metadata),
  };
}

export async function logEvent(event) {
  const entry = buildEntry(event);
  try {
    if (entry.severity === 'ERROR' || entry.severity === 'CRITICAL') {
      await ErrorLog.create({
        ...entry,
        user_id: entry.user_id,
        user_model: entry.user_role === 'driver' ? 'Driver' : 'Admin',
        request_id: entry.request_id,
        method: entry.http_method,
        request_path: event.context?.request_path ? sanitizeRequestPath(event.context.request_path) : null,
        status_code: entry.http_status,
        created_at: new Date(),
      });
    } else {
      await ApplicationLog.create({ ...entry, timestamp: new Date() });
    }
    return entry.log_id;
  } catch (writeError) {
    console.error('Structured log write failed:', sanitizeLogData({ event: entry.event_name, severity: entry.severity, code: writeError?.code, message: writeError?.message }));
    return null;
  }
}

export async function logAccessEvent(event) {
  const entry = buildEntry({ ...event, severity: event.severity || 'INFO' });
  try {
    await AccessLog.create({ ...entry, metadata: sanitizeLogData(event.context?.metadata || event.metadata || {}), timestamp: new Date() });
    return entry.log_id;
  } catch (writeError) {
    console.error('Access log write failed:', sanitizeLogData({ event: entry.event_name, code: writeError?.code, message: writeError?.message }));
    return null;
  }
}

export async function recordError(error, context = {}) {
  return logEvent({
    eventName: context.eventName || 'API_ERROR',
    severity: context.severity || (Number(context.http_status) >= 500 ? 'ERROR' : 'WARNING'),
    message: error?.message || 'Request failed',
    error,
    module: context.module || 'errorHandler',
    functionName: context.functionName || 'errorHandler',
    context: { ...context, environment: env.nodeEnv },
  });
}
