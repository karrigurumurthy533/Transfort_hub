import mongoose from 'mongoose';

const { Schema } = mongoose;

const attendanceSchema = new Schema(
  {
    driver_id: { type: Schema.Types.ObjectId, ref: 'Driver', required: true },
    attendance_date: { type: String, required: true },
    check_in_at: { type: Date, default: Date.now },
    check_out_at: { type: Date, default: null },
    duration_seconds: { type: Number, default: null },
    office_pickup_photo_url: { type: String, default: null },
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  },
);

attendanceSchema.index({ driver_id: 1, attendance_date: 1 }, { unique: true });
attendanceSchema.index({ attendance_date: 1, driver_id: 1 });

export const Attendance =
  mongoose.models.Attendance || mongoose.model('Attendance', attendanceSchema);
export default Attendance;
