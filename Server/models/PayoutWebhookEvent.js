import mongoose from 'mongoose';

const { Schema } = mongoose;

const payoutWebhookEventSchema = new Schema({
  provider_event_id: { type: String, required: true, unique: true, trim: true },
  event_type: { type: String, required: true, trim: true },
  provider_payout_id: { type: String, default: null, trim: true },
  reference_id: { type: String, default: null, trim: true },
  state: { type: String, enum: ['RECEIVED', 'PROCESSING', 'PROCESSED'], default: 'RECEIVED', index: true },
  processing_started_at: { type: Date, default: null },
  received_at: { type: Date, default: Date.now },
  processed_at: { type: Date, default: null },
  last_error: { type: String, default: null, maxlength: 500 },
}, { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } });

export const PayoutWebhookEvent = mongoose.models.PayoutWebhookEvent
  || mongoose.model('PayoutWebhookEvent', payoutWebhookEventSchema);
export default PayoutWebhookEvent;
