import mongoose from 'mongoose';

const { Schema } = mongoose;

const bankSchema = new Schema(
  {
    driver_id: { type: Schema.Types.ObjectId, ref: 'Driver', required: true, unique: true },
    account_holder_name: { type: String, required: true, trim: true },
    account_number: { type: String, required: true, trim: true },
    ifsc_code: { type: String, required: true, uppercase: true, trim: true },
    bank_name: { type: String, required: true, trim: true },
    branch_name: { type: String, default: null, trim: true },
    upi_id: { type: String, default: null, trim: true },
    razorpay_contact_id: { type: String, default: null, trim: true },
    razorpay_fund_account_id: { type: String, default: null, trim: true },
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  },
);

export const Bank = mongoose.models.Bank || mongoose.model('Bank', bankSchema);
export default Bank;
