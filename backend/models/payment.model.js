import mongoose from "mongoose";

const limitationsSchema = new mongoose.Schema(
	{
		storage: { type: String, default: '10 GB' },
		fileSize: { type: String, default: '1 GB' },
		transfers: { type: String, default: '50/month' },
		users: { type: String, default: '1 user' },
		support: { type: String, default: 'Email support' },
	},
	{ _id: false }
);

const paymentSchema = new mongoose.Schema(
	{
		name: { type: String, required: true },
		description: { type: String, required: true },
		price: { type: Number, required: true },
		billingPeriod: { type: String, required: true },
		originalPrice: { type: Number, required: true },

		popular: { type: Boolean, default: false },
		buttonText: { type: String, default: 'Get Started' },
		buttonLink: { type: String, default: '/signup?plan=basic' },

		// Newly added fields
		features: {
			type: [String],
			default: () => ['1', '2', '3', '4'],
		},
		limitations: {
			type: limitationsSchema,
			default: () => ({
				storage: '10 GB',
				fileSize: '1 GB',
				transfers: '50/month',
				users: '1 user',
				support: 'Email support',
			}),
		},

		priceType: { type: String, enum: ['one-time', 'recurring'], default: 'recurring' },
		priceId: { type: String, required: true },
		priceLink: { type: String, default: '', required: true },

		visible: { type: Boolean, default: true },

		// For sorting in UI
		order: { type: Number, default: 1 },
	},
	{ timestamps: true }
);

const Payment = mongoose.model('Payment', paymentSchema);
export default Payment;