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

const featureSchema = new mongoose.Schema(
	{
		name: { type: String, required: true },
		description: { type: String, required: true },
		icon: { type: String, required: true },
		category: { type: String, required: true },
		order: { type: Number, required: true },
	},
	{ _id: false }
);

const paymentFeaturesSchema = new mongoose.Schema(
	{
		limitations: { type: limitationsSchema, required: true },
		features: { type: [featureSchema], required: true },
	},
	{ timestamps: true }
);

const PaymentFeatures = mongoose.model("PaymentFeatures", paymentFeaturesSchema);

export default PaymentFeatures;