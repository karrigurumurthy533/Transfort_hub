import mongoose from 'mongoose';

const { Schema } = mongoose;

const driverLocationSchema = new Schema({
  ride_id: { type: Schema.Types.ObjectId, required: true, unique: true, index: true },
  order_import_id: { type: Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
  driver_id: { type: Schema.Types.ObjectId, ref: 'Driver', required: true, index: true },
  latitude: { type: Number, required: true, min: -90, max: 90 },
  longitude: { type: Number, required: true, min: -180, max: 180 },
  accuracy: { type: Number, default: null, min: 0 },
  heading: { type: Number, default: null, min: 0, max: 360 },
  speed: { type: Number, default: null, min: 0 },
  recorded_at: { type: Date, required: true, index: true },
  expires_at: { type: Date, required: true },
}, { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } });

driverLocationSchema.index({ expires_at: 1 }, { expireAfterSeconds: 0 });

driverLocationSchema.index({ driver_id: 1, recorded_at: -1 });

export const DriverLocation = mongoose.models.DriverLocation || mongoose.model('DriverLocation', driverLocationSchema, 'driver_locations');
export default DriverLocation;
