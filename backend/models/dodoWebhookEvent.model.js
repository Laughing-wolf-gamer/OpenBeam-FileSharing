import mongoose from 'mongoose';

const dodoWebhookEventSchema = new mongoose.Schema(
	{
		eventId: { type: String, required: true, unique: true, index: true },
		type: { type: String, default: '' },
		orderId: { type: String, default: '', index: true },
		paymentId: { type: String, default: '', index: true },
	},
	{ timestamps: true }
);

const DodoWebhookEvent = mongoose.model('DodoWebhookEvent', dodoWebhookEventSchema);
export default DodoWebhookEvent;
