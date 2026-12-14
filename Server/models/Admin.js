import mongoose from 'mongoose';

const { Schema } = mongoose;

const adminSchema = new Schema(
  {
    user_code: { type: String, required: true, unique: true, trim: true },
    full_name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password_hash: { type: String, default: null },
    is_first_login: { type: Boolean, default: false },
    gender: { type: String, default: null },
    role: {
      type: String,
      required: true,
      enum: ['admin', 'project_manager', 'unit_manager'],
      index: true,
    },
    created_by: { type: Schema.Types.ObjectId, ref: 'Admin', default: null, index: true },
    mobile_number: { type: String, default: null, trim: true },
    full_address: { type: String, default: null },
    document_proofs: { type: [Schema.Types.Mixed], default: [] },
    status: { type: String, default: 'active', enum: ['active', 'inactive'] },
    joined_at: { type: Date, default: Date.now },
  },
  {
    collection: 'admin',
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  },
);

adminSchema.index({ role: 1, status: 1 });

export const Admin = mongoose.models.Admin || mongoose.model('Admin', adminSchema, 'admin');
export default Admin;
