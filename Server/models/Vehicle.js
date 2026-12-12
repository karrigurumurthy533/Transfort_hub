import mongoose from 'mongoose';

const { Schema } = mongoose;

const vehicleSchema = new Schema(
  {
    driver_id: { type: Schema.Types.ObjectId, ref: 'Driver', required: true, unique: true },
    vehicle_number: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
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
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  },
);

export const Vehicle = mongoose.models.Vehicle || mongoose.model('Vehicle', vehicleSchema);
export default Vehicle;
