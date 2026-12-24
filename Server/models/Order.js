import mongoose from 'mongoose';

const { Schema } = mongoose;

const orderItemSchema = new Schema({
  item_code: { type: String, default: null, trim: true, maxlength: 120 },
  item_name: { type: String, default: null, trim: true, maxlength: 300 },
  quantity: { type: Number, default: null, min: 0 },
}, { _id: false });

const orderSchema = new Schema({
  provider: { type: String, enum: ['DMART', 'CEMENT_FACTORY'], default: 'DMART', index: true },
  external_order_id: { type: String, default: '', trim: true, maxlength: 120 },
  unit_id: { type: String, default: '', trim: true, maxlength: 120 },
  recipient_name: { type: String, default: '', trim: true, maxlength: 160 },
  recipient_phone: { type: String, default: '', trim: true, maxlength: 32 },
  pickup_location: { type: String, default: '', trim: true, maxlength: 2000 },
  drop_location: { type: String, default: '', trim: true, maxlength: 2000 },
  pickup_pincode: { type: String, default: '', trim: true, validate: (value) => !value || /^\d{6}$/.test(value) },
  drop_pincode: { type: String, default: '', trim: true, validate: (value) => !value || /^\d{6}$/.test(value) },
  pickup_latitude: { type: Number, default: null, min: -90, max: 90 },
  pickup_longitude: { type: Number, default: null, min: -180, max: 180 },
  drop_latitude: { type: Number, default: null, min: -90, max: 90 },
  drop_longitude: { type: Number, default: null, min: -180, max: 180 },
  assigned_driver_id: { type: Schema.Types.ObjectId, ref: 'Driver', default: null },
  driver_response_status: { type: String, enum: ['PENDING', 'ACCEPTED', 'REJECTED'], default: 'PENDING', index: true },
  tracking_status: { type: String, enum: ['NOT_STARTED', 'ACTIVE', 'COMPLETED', 'CANCELLED'], default: 'NOT_STARTED', index: true },
  tracking_started_at: { type: Date, default: null },
  tracking_stopped_at: { type: Date, default: null },
  items: { type: [orderItemSchema], default: [] },
  scheduled_window: { type: String, default: '', trim: true, maxlength: 160 },
  order_status: { type: String, default: 'DRAFT', trim: true, maxlength: 40 },
}, { _id: true });

const dmartOrderImportSchema = new Schema({
  provider: { type: String, enum: ['DMART', 'CEMENT_FACTORY'], default: 'DMART', index: true },
  uploaded_by: { type: Schema.Types.ObjectId, ref: 'Admin', required: true, index: true },
  uploaded_by_name: { type: String, required: true },
  source_file_name: { type: String, required: true },
  source_mime_type: { type: String, required: true },
  source_sha256: { type: String, required: true, index: true },
  status: { type: String, enum: ['DRAFT', 'APPROVED', 'SUBMITTED'], default: 'DRAFT', index: true },
  extraction_warnings: { type: [String], default: [] },
  orders: { type: [orderSchema], default: [] },
  submitted_at: { type: Date, default: null },
  approved_by: { type: Schema.Types.ObjectId, ref: 'Admin', default: null },
  approved_at: { type: Date, default: null },
}, { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } });

dmartOrderImportSchema.index({ uploaded_by: 1, created_at: -1 });
dmartOrderImportSchema.index({ status: 1, 'orders.assigned_driver_id': 1 });

export const Order = mongoose.models.Order || mongoose.model('Order', dmartOrderImportSchema, 'orders');
export default Order;
