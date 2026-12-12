import mongoose from 'mongoose';

const { Schema } = mongoose;

const leaveSchema = new Schema(
  {
    driver_id: { type: Schema.Types.ObjectId, ref: 'Driver', required: true, index: true },
    start_date: { type: String, required: true },
    end_date: { type: String, required: true },
    reason: { type: String, required: true },
    status: { type: String, default: 'pending', enum: ['pending', 'approved', 'rejected'], index: true },
    reviewed_by: { type: Schema.Types.ObjectId, ref: 'Admin', default: null },
    reviewed_at: { type: Date, default: null },
    reviewer_note: { type: String, default: null },
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  },
);

leaveSchema.index({ driver_id: 1, status: 1, start_date: 1, end_date: 1 });

export const Leave = mongoose.models.Leave || mongoose.model('Leave', leaveSchema);
export default Leave;
