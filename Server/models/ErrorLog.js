import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';

const { Schema } = mongoose;

const errorLogSchema = new Schema(
  {
    log_id: { type: String, default: randomUUID, unique: true, sparse: true },
    event_name: { type: String, default: 'API_ERROR', index: true },
    severity: { type: String, enum: ['SUCCESS', 'INFO', 'DEBUG', 'WARNING', 'ERROR', 'CRITICAL', 'SECURITY'], default: 'ERROR', index: true },
    service: { type: String, default: 'transporthub-api' },
    environment: { type: String, default: 'development', index: true },
    correlation_id: { type: String, default: null, index: true },
    user_role: { type: String, default: null },
    http_status: { type: Number, default: null },
    module: { type: String, default: null },
    function_name: { type: String, default: null },
    metadata: { type: Schema.Types.Mixed, default: {} },
    request_id: { type: String, default: null },
    user_id: { type: Schema.Types.ObjectId, refPath: 'user_model', default: null },
    user_model: { type: String, enum: ['Admin', 'Driver'], default: 'Admin' },
    method: { type: String, default: null },
    request_path: { type: String, default: null },
    status_code: { type: Number, default: null },
    message: { type: String, default: null },
    stack_trace: { type: String, default: null },
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: false },
  },
);
errorLogSchema.index({ created_at: -1, status_code: 1 });

export const ErrorLog =
  mongoose.models.ErrorLog || mongoose.model('ErrorLog', errorLogSchema);
export default ErrorLog;
