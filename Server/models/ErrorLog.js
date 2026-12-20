import mongoose from 'mongoose';

const { Schema } = mongoose;

const errorLogSchema = new Schema(
  {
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

export const ErrorLog =
  mongoose.models.ErrorLog || mongoose.model('ErrorLog', errorLogSchema);
export default ErrorLog;
