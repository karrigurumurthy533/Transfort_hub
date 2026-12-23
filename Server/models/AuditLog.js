import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';

const { Schema } = mongoose;

const auditLogSchema = new Schema(
  {
    log_id: { type: String, default: randomUUID, unique: true, sparse: true },
    event_name: { type: String, default: null, index: true },
    severity: { type: String, enum: ['SUCCESS', 'INFO', 'DEBUG', 'WARNING', 'ERROR', 'CRITICAL', 'SECURITY'], default: 'INFO', index: true },
    service: { type: String, default: 'transporthub-api' },
    environment: { type: String, default: 'development', index: true },
    message: { type: String, default: null },
    error_code: { type: String, default: null },
    request_id: { type: String, default: null, index: true },
    correlation_id: { type: String, default: null, index: true },
    user_role: { type: String, default: null },
    http_method: { type: String, default: null },
    http_status: { type: Number, default: null },
    module: { type: String, default: null },
    function_name: { type: String, default: null },
    actor_user_id: { type: Schema.Types.ObjectId, refPath: 'actor_model', default: null, index: true },
    actor_model: { type: String, enum: ['Admin', 'Driver'], default: 'Admin' },
    action: { type: String, required: true, index: true },
    entity_type: { type: String, required: true, index: true },
    entity_id: { type: String, required: true, index: true },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  {
    timestamps: { createdAt: 'timestamp', updatedAt: false },
  },
);
auditLogSchema.index({ timestamp: -1, action: 1 });

export const AuditLog =
  mongoose.models.AuditLog || mongoose.model('AuditLog', auditLogSchema);
export default AuditLog;
