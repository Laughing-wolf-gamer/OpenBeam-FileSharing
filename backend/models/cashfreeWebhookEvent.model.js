import mongoose from 'mongoose';

const cashfreeWebhookEventSchema = new mongoose.Schema(
	{
		eventId: { type: String, required: true, unique: true, index: true },
		type: { type: String, default: '' },
		orderId: { type: String, default: '', index: true },
	},
	{ timestamps: true }
);

const CashfreeWebhookEvent = mongoose.model('CashfreeWebhookEvent', cashfreeWebhookEventSchema);
export default CashfreeWebhookEvent;
