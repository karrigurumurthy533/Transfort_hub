import { randomUUID } from 'node:crypto';
import env from '../config/env.js';
import { AuditLog } from '../models/index.js';
import { getLogContext } from './logContext.js';
import { sanitizeLogData } from './logSanitizer.js';

export async function recordAuditLog({
  actorUserId = null,
  actorModel = 'Admin',
  actorRole = null,
  action,
  entityType,
  entityId,
  message = null,
  severity = 'INFO',
  metadata = {},
  throwOnFailure = false,
  requestId = null,
  correlationId = null,
}) {
  try {
    const context = getLogContext({
      ...(requestId ? { request_id: requestId } : {}),
      ...(correlationId ? { correlation_id: correlationId } : {}),
    });
    const log = await AuditLog.create({
      log_id: randomUUID(),
      event_name: action,
      severity,
      service: 'transporthub-api',
      environment: env.nodeEnv,
      message: message || `${action} on ${entityType}`,
      actor_user_id: actorUserId || context.user_id,
      actor_model: actorModel,
      action,
      entity_type: entityType,
      entity_id: String(entityId),
      request_id: context.request_id,
      correlation_id: context.correlation_id,
      user_role: actorRole || context.user_role,
      http_method: context.http_method,
      http_status: context.http_status,
      module: 'auditLogger',
      function_name: 'recordAuditLog',
      metadata: sanitizeLogData(metadata),
    });
    return log;
  } catch (error) {
    console.error('Audit log write failed:', sanitizeLogData({ name: error?.name, code: error?.code, message: error?.message }));
    if (throwOnFailure) throw error;
    return null;
  }
}
