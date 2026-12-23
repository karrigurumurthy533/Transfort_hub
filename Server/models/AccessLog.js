import mongoose from 'mongoose';

const { Schema } = mongoose;
const accessLogSchema = new Schema({
  log_id: { type: String, required: true, unique: true, sparse: true },
  event_name: { type: String, required: true, default: 'HTTP_REQUEST_COMPLETED' },
  severity: { type: String, required: true, default: 'INFO' },
  service: { type: String, required: true, default: 'transporthub-api' },
  environment: { type: String, required: true },
  request_id: { type: String, default: null, index: true },
  correlation_id: { type: String, default: null, index: true },
  user_id: { type: String, default: null, index: true },
  user_role: { type: String, default: null },
  http_method: { type: String, required: true },
  http_status: { type: Number, required: true, index: true },
  module: { type: String, default: null },
  function_name: { type: String, default: null },
  message: { type: String, required: true },
  metadata: { type: Schema.Types.Mixed, default: {} },
  timestamp: { type: Date, required: true, default: Date.now, index: true },
}, { collection: 'access_logs', versionKey: false });
accessLogSchema.index({ timestamp: -1, http_status: 1 });
export const AccessLog = mongoose.models.AccessLog || mongoose.model('AccessLog', accessLogSchema);
