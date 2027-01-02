import mongoose from 'mongoose';
const { Schema } = mongoose;
const dispatchSchema = new Schema({
  title: { type: String, required: true, trim: true, maxlength: 200 }, source_file_name: { type: String, required: true }, source_mime_type: { type: String, required: true },
  storage_path: { type: String, required: true }, cloudinary_public_id: { type: String, default: null }, uploaded_by: { type: Schema.Types.ObjectId, ref: 'Admin', required: true },
  status: { type: String, enum: ['OPEN','ACCEPTED','IN_PROGRESS','DELIVERED'], default: 'OPEN', index: true },
  accepted_vendor_id: { type: Schema.Types.ObjectId, ref: 'Vendor', default: null, index: true }, accepted_at: { type: Date, default: null },
  invoice: { file_name: String, mime_type: String, storage_path: String, cloudinary_public_id: String, uploaded_at: Date },
  signed_invoice: { file_name: String, mime_type: String, storage_path: String, cloudinary_public_id: String, uploaded_at: Date },
}, { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } });
dispatchSchema.index({ status: 1, created_at: -1 });
export const VendorDispatch = mongoose.models.VendorDispatch || mongoose.model('VendorDispatch', dispatchSchema);
export default VendorDispatch;
