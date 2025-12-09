import mongoose from "mongoose";

const customerSchema = new mongoose.Schema({
	userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true},
	email: { type: String, required: true, unique: true },
	priceId: { type: String, required: true },
	stripeCustomerId: { type: String, required: true, unique: true },
	hasActiveSubscription: { type: Boolean, default: false },
}, { timestamps: true });

const Customer = mongoose.model('Customer', customerSchema);

export default Customer;