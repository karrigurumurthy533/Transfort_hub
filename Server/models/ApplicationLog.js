import mongoose from 'mongoose';

const { Schema } = mongoose;
const applicationLogSchema = new Schema({
  log_id: { type: String, required: true, unique: true, sparse: true },
  event_name: { type: String, required: true, index: true },
  severity: { type: String, enum: ['SUCCESS', 'INFO', 'DEBUG', 'WARNING', 'ERROR', 'CRITICAL', 'SECURITY'], required: true, index: true },
  service: { type: String, required: true, index: true },
  environment: { type: String, required: true, index: true },
  message: { type: String, required: true },
  error_code: { type: String, default: null },
  stack_trace: { type: String, default: null },
  request_id: { type: String, default: null, index: true },
  correlation_id: { type: String, default: null, index: true },
  user_id: { type: String, default: null, index: true },
  user_role: { type: String, default: null },
  http_method: { type: String, default: null },
  http_status: { type: Number, default: null },
  module: { type: String, default: null },
  function_name: { type: String, default: null },
  metadata: { type: Schema.Types.Mixed, default: {} },
  timestamp: { type: Date, required: true, default: Date.now, index: true },
}, { collection: 'application_logs', versionKey: false });
applicationLogSchema.index({ timestamp: -1, severity: 1 });
applicationLogSchema.index({ environment: 1, service: 1, timestamp: -1 });
export const ApplicationLog = mongoose.models.ApplicationLog || mongoose.model('ApplicationLog', applicationLogSchema);
