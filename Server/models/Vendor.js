import mongoose from 'mongoose';
const { Schema } = mongoose;
const documentSchema = new Schema({ document_type: { type: String, required: true }, file_name: { type: String, required: true }, mime_type: { type: String, required: true }, storage_path: { type: String, required: true }, cloudinary_public_id: { type: String, default: null }, uploaded_at: { type: Date, default: Date.now } }, { _id: true });
const vendorSchema = new Schema({
  user_code: { type: String, required: true, unique: true }, role: { type: String, default: 'vendor', enum: ['vendor'], immutable: true },
  full_name: { type: String, required: true, trim: true, maxlength: 160 }, business_name: { type: String, default: '', trim: true, maxlength: 160 }, contact_name: { type: String, default: '', trim: true, maxlength: 160 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true }, mobile_number: { type: String, required: true, trim: true },
  business_type: { type: String, default: '' }, gstin: { type: String, default: '' }, pan_number: { type: String, default: '' }, full_address: { type: String, default: '', maxlength: 2000 },
  assigned_unit_manager_id: { type: Schema.Types.ObjectId, ref: 'Admin', default: null, index: true },
  documents: { type: [documentSchema], default: [] }, kyc_status: { type: String, enum: ['PENDING','UNDER_REVIEW','APPROVED','REJECTED','NEEDS_CORRECTION'], default: 'PENDING', index: true },
  kyc_remarks: { type: String, default: null }, kyc_reviewed_by: { type: Schema.Types.ObjectId, ref: 'Admin', default: null }, kyc_reviewed_at: { type: Date, default: null },
  status: { type: String, enum: ['active','inactive'], default: 'active' }, joined_at: { type: Date, default: Date.now },
}, { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } });
vendorSchema.index({ kyc_status:  1, created_at: -1 });
export const Vendor = mongoose.models.Vendor || mongoose.model('Vendor', vendorSchema);
export default Vendor;
