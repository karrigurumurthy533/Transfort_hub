import mongoose from 'mongoose';

const { Schema } = mongoose;

const uploadSchema = new Schema(
  {
    user_id: { type: Schema.Types.ObjectId, ref: 'Driver', required: true, index: true },
    order_import_id: { type: Schema.Types.ObjectId, ref: 'Order', default: null, index: true },
    order_id: { type: Schema.Types.ObjectId, default: null, index: true },
    document_type: { type: String, required: true },
    file_name: { type: String, required: true },
    mime_type: { type: String, required: true },
    storage_path: { type: String, required: true },
    cloudinary_public_id: { type: String, default: null },
    verification_status: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED', 'NEEDS_CORRECTION'],
      default: 'PENDING',
    },
    rejection_reason: { type: String, default: null },
    verified_by: { type: Schema.Types.ObjectId, ref: 'Admin', default: null },
    verified_at: { type: Date, default: null },
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  },
);

uploadSchema.index({ user_id: 1, document_type: 1 });

export const Upload = mongoose.models.Upload || mongoose.model('Upload', uploadSchema);
export default Upload;
