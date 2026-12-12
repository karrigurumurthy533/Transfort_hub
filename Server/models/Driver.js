import mongoose from 'mongoose';

const { Schema } = mongoose;

const driverDocumentSchema = new Schema(
  {
    document_type: {
      type: String,
      required: true,
      enum: [
        'profile_photo',
        'aadhaar',
        'pan',
        'license',
        'driving_license',
        'signature',
        'vehicle_rc',
      ],
    },
    document_url: { type: String, required: true },
    cloudinary_public_id: { type: String, default: null },
    file_name: { type: String, default: null },
    mime_type: { type: String, default: null },
    verification_status: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED', 'NEEDS_CORRECTION'],
      default: 'PENDING',
    },
    rejection_reason: { type: String, default: null },
    verified_by: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    verified_at: { type: Date, default: null },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } },
);

const driverVehicleSchema = new Schema(
  {
    vehicle_number: { type: String, required: true, uppercase: true, trim: true },
    vehicle_type: { type: String, default: null, trim: true },
    rc_document_url: { type: String, required: true },
    rc_cloudinary_public_id: { type: String, default: null },
    rc_file_name: { type: String, default: null },
    rc_mime_type: { type: String, default: null },
    status: {
      type: String,
      enum: ['ACTIVE', 'INACTIVE', 'NEEDS_INSPECTION', 'OUT_OF_SERVICE'],
      default: 'ACTIVE',
    },
  },
  { _id: false },
);

const driverSchema = new Schema(
  {
    user_code: { type: String, required: true, unique: true, trim: true },
    role: { type: String, default: 'driver', enum: ['driver'], immutable: true },
    full_name: { type: String, required: true, trim: true, maxlength: 160 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
    mobile_number: { type: String, required: true, trim: true, maxlength: 32 },
    gender: { type: String, required: true, enum: ['male', 'female', 'other'] },
    date_of_birth: { type: String, required: true },
    full_address: { type: String, required: true, maxlength: 2000 },
    assigned_unit_id: { type: Schema.Types.ObjectId, ref: 'Service', default: null },
    license_number: { type: String, default: null, trim: true, uppercase: true },
    license_expiry: { type: String, default: null },
    account_holder: { type: String, default: null, trim: true, maxlength: 160 },
    bank_account_number: { type: String, default: null, trim: true, maxlength: 34 },
    ifsc_code: { type: String, default: null, trim: true, uppercase: true, maxlength: 11 },
    bank_name: { type: String, default: null, trim: true, maxlength: 120 },
    bank_branch: { type: String, default: null, trim: true, maxlength: 120 },
    documents: { type: [driverDocumentSchema], default: [] },
    vehicle: { type: driverVehicleSchema, default: null },
    signature_text: { type: String, default: null, trim: true, maxlength: 160 },
    signature_svg: { type: String, default: null, maxlength: 200000 },
    signature_url: { type: String, default: null },
    signature_public_id: { type: String, default: null },
    tcaccept: { type: Boolean, default: false },
    kyc_status: {
      type: String,
      enum: ['PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'NEEDS_CORRECTION'],
      default: 'PENDING',
      index: true,
    },
    kyc_remarks: { type: String, default: null },
    kyc_reviewed_by: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    kyc_reviewed_at: { type: Date, default: null },
    registration_step: {
      type: String,
      enum: ['PERSONAL_DETAILS', 'DOCUMENTS_SUBMITTED', 'KYC_APPROVED', 'VEHICLE_REGISTERED', 'COMPLETE'],
      default: 'DOCUMENTS_SUBMITTED',
    },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
    joined_at: { type: Date, default: Date.now },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } },
);

driverSchema.index({ license_number: 1 }, {
  unique: true,
  partialFilterExpression: { license_number: { $type: 'string' } },
});

driverSchema.index({ kyc_status: 1, created_at: -1 });
driverSchema.index({ mobile_number: 1 });

export const Driver = mongoose.models.Driver || mongoose.model('Driver', driverSchema);
export default Driver;
