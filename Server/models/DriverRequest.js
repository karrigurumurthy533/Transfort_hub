import mongoose from 'mongoose';

const { Schema } = mongoose;

const driverRequestSchema = new Schema(
  {
    driver_id: { type: Schema.Types.ObjectId, ref: 'Driver', required: true, index: true },
    request_type: {
      type: String,
      required: true,
      enum: ['DELAY', 'ISSUE', 'EXTRA_EXPENSE'],
      index: true,
    },
    delivery_id: { type: String, default: null, trim: true },
    reason: { type: String, required: true, trim: true },
    description: { type: String, default: null, trim: true },
    expected_delay_minutes: { type: Number, default: null, min: 1 },
    category: {
      type: String,
      enum: [
        'vehicle_breakdown',
        'accident',
        'recipient_unavailable',
        'order_mismatch',
        'road_blockage',
        'app_problem',
        'other',
      ],
      default: null,
    },
    severity: {
      type: String,
      enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
      default: null,
    },
    expense_type: { type: String, default: null, trim: true },
    amount: { type: Number, default: null, min: 0 },
    location: { type: Schema.Types.Mixed, default: null },
    attachment_url: { type: String, default: null },
    attachment_public_id: { type: String, default: null },
    attachment_mime_type: { type: String, default: null },
    status: {
      type: String,
      default: 'PENDING',
      enum: ['PENDING', 'APPROVED', 'REJECTED', 'ESCALATED', 'RESOLVED'],
      index: true,
    },
    reviewed_by: { type: Schema.Types.ObjectId, ref: 'Admin', default: null },
    reviewed_at: { type: Date, default: null },
    reviewer_note: { type: String, default: null },
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  },
);

driverRequestSchema.index({ driver_id: 1, created_at: -1 });
driverRequestSchema.index({ status: 1, request_type: 1, created_at: -1 });

export const DriverRequest =
  mongoose.models.DriverRequest || mongoose.model('DriverRequest', driverRequestSchema);
export default DriverRequest;
