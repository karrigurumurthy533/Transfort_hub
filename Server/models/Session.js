import mongoose from 'mongoose';

const { Schema } = mongoose;

const sessionSchema = new Schema(
  {
    user_id: { type: Schema.Types.ObjectId, refPath: 'account_model', required: true, index: true },
    account_model: { type: String, enum: ['Admin', 'Driver', 'Vendor'], default: 'Admin' },
    role: { type: String, required: true },
    token_hash: { type: String, required: true, unique: true },
    expires_at: { type: Date, required: true },
    revoked_at: { type: Date, default: null },
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: false },
  },
);

sessionSchema.index({ expires_at: 1 }, { expireAfterSeconds: 0 });

export const Session = mongoose.models.Session || mongoose.model('Session', sessionSchema);
export default Session;
