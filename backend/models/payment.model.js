import mongoose from "mongoose";

const ENTITLEMENT_KEYS = [
	'workspace.create',
	'file.replace.keep-link',
	'file.lifecycle.advanced',
];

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
		priceType: { type: String, enum: ['one-time', 'recurring'], default: 'recurring' },
		tokenAmount: { type: Number, default: null },
		trialDays: { type: Number, default: 0, min: 0 },
		tokenGrantCadence: {
			type: String,
			enum: ['once', 'billing-cycle'],
			default: function () {
				return this.priceType === 'one-time' ? 'once' : 'billing-cycle';
			},
		},
		priceId: { type: String },
		prodPriceId:{type: String},
		priceLink: { type: String, default: '' },

		visible: { type: Boolean, default: true },

		// Admin-configured display feature strings shown on plan cards
		features: [{ type: String }],

		// For sorting in UI
		order: { type: Number, default: 1 },
		entitlements: [{ type: String, enum: ENTITLEMENT_KEYS }],
	},
	{ timestamps: true }
);

const Payment = mongoose.model('Payment', paymentSchema);
export default Payment;