import mongoose from 'mongoose';

const { Schema } = mongoose;

const userSchema = new Schema(
  {
    user_code: { type: String, required: true, unique: true, trim: true },
    full_name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password_hash: { type: String, default: null },
    gender: { type: String, default: null },
    role: {
      type: String,
      required: true,
      enum: ['admin', 'project_manager', 'unit_manager'],
      index: true,
    },
    mobile_number: { type: String, default: null, trim: true },
    full_address: { type: String, default: null },
    date_of_birth: { type: String, default: null },
    tcaccept: { type: Boolean, default: false },
    assigned_unit_id: { type: Schema.Types.ObjectId, ref: 'Service', default: null },
    document_proofs: { type: [Schema.Types.Mixed], default: [] },
    status: { type: String, default: 'active', enum: ['active', 'inactive'] },
    joined_at: { type: Date, default: Date.now },
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  },
);

userSchema.index({ role: 1, status: 1, mobile_number: 1 });
userSchema.index({ role: 1, created_at: -1 });
export const User = mongoose.models.User || mongoose.model('User', userSchema);
export default User;
