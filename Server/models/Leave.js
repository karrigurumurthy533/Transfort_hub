import mongoose from 'mongoose';

const { Schema } = mongoose;

const leaveSchema = new Schema(
  {
    // driver_id is retained for existing driver leave records and older clients.
    driver_id: { type: Schema.Types.ObjectId, ref: 'Driver', default: null, index: true },
    applicant_id: { type: Schema.Types.ObjectId, required: true, refPath: 'applicant_model', index: true },
    applicant_model: { type: String, required: true, enum: ['Driver', 'Admin'] },
    applicant_role: { type: String, required: true, enum: ['driver', 'unit_manager', 'project_manager'] },
    current_reviewer_role: { type: String, required: true, enum: ['unit_manager', 'project_manager', 'admin', 'project_manager_or_admin'], index: true },
    assigned_unit_manager_id: { type: Schema.Types.ObjectId, ref: 'Admin', default: null, index: true },
    review_history: {
      type: [{
        reviewer_id: { type: Schema.Types.ObjectId, ref: 'Admin', required: true },
        reviewer_role: { type: String, required: true, enum: ['unit_manager', 'project_manager', 'admin'] },
        decision: { type: String, required: true, enum: ['approved', 'rejected'] },
        reviewer_note: { type: String, default: null },
        reviewed_at: { type: Date, required: true },
      }],
      default: [],
    },
    start_date: { type: String, required: true },
    end_date: { type: String, required: true },
    leave_type: { type: String, default: 'Other', enum: ['Annual', 'Sick', 'Personal', 'Other'] },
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
leaveSchema.index({ applicant_id: 1, applicant_model: 1, status: 1, start_date: 1, end_date: 1 });

export const Leave = mongoose.models.Leave || mongoose.model('Leave', leaveSchema);
export default Leave;
