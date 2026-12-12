import mongoose from 'mongoose';

const { Schema } = mongoose;

const passwordResetTokenSchema = new Schema(
  {
    user_id: { type: Schema.Types.ObjectId, refPath: 'user_model', required: true, index: true },
    user_model: { type: String, enum: ['Admin'], default: 'Admin' },
    token_hash: { type: String, required: true, unique: true },
    expires_at: { type: Date, required: true },
    used_at: { type: Date, default: null },
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: false },
  },
);

passwordResetTokenSchema.index({ expires_at: 1 }, { expireAfterSeconds: 0 });

export const PasswordResetToken =
  mongoose.models.PasswordResetToken ||
  mongoose.model('PasswordResetToken', passwordResetTokenSchema);
export default PasswordResetToken;
