import mongoose from 'mongoose';

const { Schema } = mongoose;

const transactionSchema = new Schema(
  {
    driver_id: { type: Schema.Types.ObjectId, ref: 'Driver', required: true, index: true },
    period_start: { type: Date, required: true },
    period_end: { type: Date, required: true },
    salary_period: { type: String, required: true, match: /^\d{4}-(0[1-9]|1[0-2])$/, trim: true },
    amount_paise: { type: Number, required: true, min: 100 },
    currency: { type: String, default: 'INR', immutable: true },
    status: {
      type: String,
      enum: ['DRAFT', 'SUBMITTING', 'PENDING', 'QUEUED', 'PROCESSING', 'PROCESSED', 'FAILED', 'REVERSED', 'CANCELLED', 'REJECTED'],
      default: 'DRAFT',
      index: true,
    },
    mode: { type: String, enum: ['NEFT', 'IMPS', 'UPI'], default: 'IMPS' },
    purpose: { type: String, default: 'salary', trim: true, maxlength: 100 },
    reference_id: { type: String, required: true, unique: true, trim: true, maxlength: 40 },
    narration: { type: String, trim: true, maxlength: 30 },
    razorpay_payout_id: { type: String, default: null, trim: true },
    razorpay_fund_account_id: { type: String, default: null, trim: true },
    idempotency_key: { type: String, default: null, trim: true, minlength: 4, maxlength: 36 },
    processing_started_at: { type: Date, default: null },
    payout_attempts: {
      type: [{
        idempotency_key: { type: String, required: true },
        reference_id: { type: String, required: true },
        razorpay_payout_id: { type: String, required: true },
        razorpay_fund_account_id: { type: String, default: null },
        mode: { type: String, required: true },
        status: { type: String, required: true },
        utr: { type: String, default: null },
        failure_reason: { type: String, default: null },
        recorded_at: { type: Date, default: Date.now },
      }],
      default: [],
    },
    bank_snapshot: { type: Schema.Types.Mixed, default: {} },
    beneficiary_reviewed_by: { type: Schema.Types.ObjectId, ref: 'Admin', default: null },
    beneficiary_reviewed_at: { type: Date, default: null },
    failure_reason: { type: String, default: null, trim: true },
    utr: { type: String, default: null, trim: true },
    processed_at: { type: Date, default: null },
    created_by: { type: Schema.Types.ObjectId, ref: 'Admin', required: true },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } },
);

transactionSchema.index({ period_start: 1, period_end: 1, driver_id: 1 });
transactionSchema.index(
  { driver_id: 1, salary_period: 1 },
  { unique: true, name: 'uniq_driver_salary_period', partialFilterExpression: { salary_period: { $type: 'string' } } },
);
transactionSchema.index(
  { razorpay_payout_id: 1 },
  { unique: true, partialFilterExpression: { razorpay_payout_id: { $type: 'string' } } },
);

export const Transaction =
  mongoose.models.Transaction || mongoose.model('Transaction', transactionSchema, 'transactions');
export default Transaction;
