import mongoose from 'mongoose';

const paymentOrderSchema = new mongoose.Schema(
	{
		provider: {
			type: String,
			enum: ['cashfree', 'stripe', 'dodo'],
			default: 'dodo',
			index: true,
		},
		orderId: { type: String, required: true, unique: true, index: true },
		userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
		planId: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment', required: true },
		amount: { type: Number, required: true },
		currency: { type: String, default: 'INR' },
		tokenAmount: { type: Number, default: 0 },
		status: { type: String, default: 'created', index: true },
		applied: { type: Boolean, default: false, index: true },
		appliedAt: { type: Date, default: null },
		meta: { type: mongoose.Schema.Types.Mixed, default: {} },
	},
	{ timestamps: true }
);

const PaymentOrder = mongoose.model('PaymentOrder', paymentOrderSchema);
export default PaymentOrder;
