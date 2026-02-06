import Stripe from 'stripe';
import Payment from '../../models/payment.model.js';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

export const createCheckoutSession = async (req, res) => {
	const { priceId, successUrl, cancelUrl } = req.body;
	const pricingPlan = await Payment.findOne({ stripePriceId: priceId });
	if (!pricingPlan) {
		return res.status(400).json({ success: false, message: 'Pricing plan not found' });
	}
	const stripePricingPlan = await stripe.prices.retrieve(priceId);
	if (!stripePricingPlan) {
		return res.status(400).json({ success: false, message: 'Invalid price ID' });
	}
	const session = await stripe.checkout.sessions.create({
		payment_method_types: ['card'],
		mode: 'subscription',
		line_items: [{ price: priceId, quantity: 1 }],
		success_url: successUrl,
		cancel_url: cancelUrl,
	});
	return res.status(200).json({ success: true,url: session.url });
}

export const fetchAllPricingPlans = async (req, res) => {
	const plans = await Payment.find({}).sort({ order: 1 });
	return res.status(200).json({ success: true,message:"Fetch successful!", data: plans });
}