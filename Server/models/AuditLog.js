import mongoose from 'mongoose';

const { Schema } = mongoose;

const auditLogSchema = new Schema(
  {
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

export const AuditLog =
  mongoose.models.AuditLog || mongoose.model('AuditLog', auditLogSchema);
export default AuditLog;
