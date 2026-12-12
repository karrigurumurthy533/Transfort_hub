import mongoose from 'mongoose';

const { Schema } = mongoose;

const orderItemSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 160 },
    quantity: { type: Number, required: true, min: 1 },
    unit_price: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const orderAddressSchema = new Schema(
  {
    contact_name: { type: String, required: true, trim: true, maxlength: 160 },
    contact_phone: { type: String, required: true, trim: true, maxlength: 32 },
    address: { type: String, required: true, trim: true, maxlength: 1000 },
    city: { type: String, default: null, trim: true, maxlength: 120 },
    pincode: { type: String, default: null, trim: true, maxlength: 16 },
    location: {
      latitude: { type: Number, default: null, min: -90, max: 90 },
      longitude: { type: Number, default: null, min: -180, max: 180 },
    },
  },
  { _id: false },
);

const statusHistorySchema = new Schema(
  {
    status: {
      type: String,
      required: true,
      enum: ['PENDING', 'ASSIGNED', 'ACCEPTED', 'PICKED_UP', 'IN_TRANSIT', 'DELIVERED', 'CANCELLED'],
    },
    changed_by: { type: Schema.Types.ObjectId, required: true },
    changed_by_role: { type: String, required: true, enum: ['driver', 'admin', 'project_manager', 'unit_manager'] },
    note: { type: String, default: null, trim: true, maxlength: 1000 },
    changed_at: { type: Date, default: Date.now },
  },
  { _id: false },
);

const orderSchema = new Schema(
  {
    order_number: { type: String, required: true, unique: true, trim: true, index: true },
    customer_name: { type: String, required: true, trim: true, maxlength: 160 },
    customer_phone: { type: String, required: true, trim: true, maxlength: 32 },
    pickup: { type: orderAddressSchema, required: true },
    dropoff: { type: orderAddressSchema, required: true },
    items: { type: [orderItemSchema], default: [] },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'INR', trim: true, uppercase: true, maxlength: 3 },
    assigned_driver_id: { type: Schema.Types.ObjectId, ref: 'Driver', default: null, index: true },
    status: {
      type: String,
      required: true,
      default: 'PENDING',
      enum: ['PENDING', 'ASSIGNED', 'ACCEPTED', 'PICKED_UP', 'IN_TRANSIT', 'DELIVERED', 'CANCELLED'],
      index: true,
    },
    scheduled_at: { type: Date, default: null },
    notes: { type: String, default: null, trim: true, maxlength: 2000 },
    status_history: { type: [statusHistorySchema], default: [] },
    created_by: { type: Schema.Types.ObjectId, required: true, ref: 'User' },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } },
);

orderSchema.index({ assigned_driver_id: 1, status: 1, created_at: -1 });
orderSchema.index({ status: 1, created_at: -1 });

export const Order = mongoose.models.Order || mongoose.model('Order', orderSchema);
export default Order;
