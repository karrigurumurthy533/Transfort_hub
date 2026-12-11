import { AuditLog } from '../models/index.js';

export async function recordAuditLog({ actorUserId = null, action, entityType, entityId, metadata = {} }) {
  try {
    await AuditLog.create({
      actor_user_id: actorUserId,
      action,
      entity_type: entityType,
      entity_id: String(entityId),
      metadata,
    });
  } catch (error) {
    console.error('Audit log write failed:', error);
  }
}
