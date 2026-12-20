import mongoose from 'mongoose';

const { Schema } = mongoose;

const driverLocationHistorySchema = new Schema({
  ride_id: { type: Schema.Types.ObjectId, required: true },
  driver_id: { type: Schema.Types.ObjectId, ref: 'Driver', required: true },
  latitude: { type: Number, required: true, min: -90, max: 90 },
  longitude: { type: Number, required: true, min: -180, max: 180 },
  accuracy: { type: Number, default: null, min: 0 },
  heading: { type: Number, default: null, min: 0, max: 360 },
  speed: { type: Number, default: null, min: 0 },
  recorded_at: { type: Date, required: true },
  expires_at: { type: Date, required: true },
}, { timestamps: { createdAt: 'created_at', updatedAt: false } });

driverLocationHistorySchema.index({ ride_id: 1, recorded_at: 1 });
driverLocationHistorySchema.index({ expires_at: 1 }, { expireAfterSeconds: 0 });

export const DriverLocationHistory = mongoose.models.DriverLocationHistory || mongoose.model('DriverLocationHistory', driverLocationHistorySchema, 'driver_location_history');
export default DriverLocationHistory;
