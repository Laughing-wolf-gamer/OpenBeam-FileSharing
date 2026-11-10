import Stripe from 'stripe';
import { recordAdminActivity } from '../../lib/adminActivity.js';
import Payment from '../../models/payment.model.js';
import User from '../../models/user.model.js';
import redis from '../../lib/connectRed.js';
import StripeWebhookEvent from '../../models/stripeWebhookEvent.model.js';
import logger from '../../lib/winston.utils.js';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

function getClientOrigin() {
	const raw = process.env.CLIENT_URL;
	if (!raw) return null;
	try {
		return new URL(raw).origin;
	} catch {
		return null;
	}
}

function buildRedirectUrl({ type }) {
	const origin = getClientOrigin();
	if (!origin) return null;
	// IMPORTANT: Stripe only replaces the literal substring `{CHECKOUT_SESSION_ID}`.
	// If we build the URL via URLSearchParams, the braces get URL-encoded (%7B/%7D)
	// and Stripe will not replace it.
	if (type === 'success') {
		return `${origin}/pricing?checkout=success&session_id={CHECKOUT_SESSION_ID}`;
	}
	return `${origin}/pricing?checkout=${encodeURIComponent(type || 'cancel')}`;
}

async function markUserCacheStale(userId) {
	if (!userId) return;
	await redis.del(`user:${userId}`).catch(() => {});
}

async function tryCreateDedupe(eventId, type) {
	if (!eventId) return false;
	try {
		await StripeWebhookEvent.create({ eventId, type: type || 'dedupe' });
		return true;
	} catch (err) {
		// Duplicate key => already processed.
		if (err?.code === 11000) return false;
		throw err;
	}
}

async function creditTokensToUser({ userId, amount }) {
	const tokens = Number(amount || 0);
	if (!Number.isFinite(tokens) || tokens <= 0) return;
	await User.findByIdAndUpdate(
		userId,
		{ $inc: { tokenBalance: tokens, tokensPurchased: tokens } },
		{ new: false }
	);
	await markUserCacheStale(userId);
}

async function applyInvoicePaid(invoice) {
	const invoiceId = invoice?.id;
	if (!invoiceId) return;

	// Idempotency across webhook + manual sync.
	const ok = await tryCreateDedupe(`applied:invoice:${invoiceId}`, 'applied.invoice');
	if (!ok) return;

	const customerId = invoice?.customer;
	if (!customerId) return;
	const priceId = invoice?.lines?.data?.[0]?.price?.id || null;
	if (!priceId) return;

	const plan = await Payment.findOne({ priceId }).lean();
	if (!plan) return;

	// Only subscriptions (recurring) should grant tokens per billing cycle.
	const tokenCadence = plan?.tokenGrantCadence || (plan?.priceType === 'one-time' ? 'once' : 'billing-cycle');
	if (tokenCadence !== 'billing-cycle') return;

	const tokenAmount = Number(plan?.tokenAmount || 0);
	if (!Number.isFinite(tokenAmount) || tokenAmount <= 0) return;

	let user = await User.findOne({ stripeCustomerId: customerId }).select('_id email stripeCustomerId').lean();
	if (!user?._id) {
		// Race-condition fallback: invoice can arrive before we saved stripeCustomerId.
		const email = invoice?.customer_email || invoice?.customer_details?.email || null;
		if (email) {
			user = await User.findOne({ email: String(email).toLowerCase().trim() })
				.select('_id email stripeCustomerId')
				.lean();
			if (user?._id && !user?.stripeCustomerId) {
				await User.findByIdAndUpdate(user._id, { $set: { stripeCustomerId: customerId } }, { new: false });
			}
		}
	}
	if (!user?._id) return;

	// Mark subscription active on successful invoice.
	await User.findByIdAndUpdate(
		user._id,
		{ $set: { hasActiveSubscription: true, priceId } },
		{ new: false }
	);
	await creditTokensToUser({ userId: String(user._id), amount: tokenAmount });
}

async function applyCheckoutSession(session) {
	const sessionId = session?.id;
	if (!sessionId) return;

	const metadata = session?.metadata || {};
	const userId = metadata.userId || session?.client_reference_id;
	if (!userId) return;

	// Resolve plan from metadata (preferred) or priceId.
	const planId = metadata.planId ? String(metadata.planId) : null;
	const priceId = metadata.priceId ? String(metadata.priceId) : null;
	let plan = null;
	if (planId) {
		plan = await Payment.findById(planId).lean();
	}
	if (!plan && priceId) {
		plan = await Payment.findOne({ priceId }).lean();
	}

	if (session?.mode === 'payment') {
		// Token pack: only credit when payment succeeded.
		logger.info('Applying checkout session for token pack purchase:', { sessionId, userId, priceId, planId });
		if (session?.payment_status !== 'paid') return;

		// Prevent double-credit if webhook + manual sync both run.
		const ok = await tryCreateDedupe(`applied:checkout_session:${sessionId}`, 'applied.checkout_session');
		if (!ok) return;

		const tokenAmount = Number(plan?.tokenAmount ?? metadata.tokenAmount ?? 0);
		if (!Number.isFinite(tokenAmount) || tokenAmount <= 0) return;
		await creditTokensToUser({ userId, amount: tokenAmount });
		return;
	}

	if (session?.mode === 'subscription') {
		// Prevent double-updating if webhook + manual sync both run.
		const ok = await tryCreateDedupe(`applied:checkout_session:${sessionId}`, 'applied.checkout_session');
		if (!ok) return;

		// Subscription: activate access here; token grants happen on invoice.paid (each billing cycle).
		logger.info('Applying checkout session for subscription:', { sessionId, userId, priceId, planId });
		await User.findByIdAndUpdate(
			userId,
			{
				$set: {
					hasActiveSubscription: true,
					stripeCustomerId: session.customer || null,
					priceId: plan?.priceId || priceId || null,
				},
			},
			{ new: false }
		);
		await markUserCacheStale(userId);
		return;
	}
}

export const createCheckoutSession = async (req, res) => {
	const { priceId } = req.body;
	if (!priceId) {
		return res.status(400).json({ success: false, message: 'priceId is required' });
	}

	const pricingPlan = await Payment.findOne({priceId}).lean();
	console.log('Fetched pricing plan for checkout session:',pricingPlan);
	if (!pricingPlan) {
		return res.status(400).json({ success: false, message: 'Pricing plan not found' });
	}
	let stripePricingPlan;
	try {
		stripePricingPlan = await stripe.prices.retrieve(priceId);
	} catch {
		stripePricingPlan = null;
	}
	if (!stripePricingPlan) return res.status(400).json({ success: false, message: 'Invalid price ID' });

	const userId = req.user?.id;
	if (!userId) {
		return res.status(401).json({ success: false, message: 'Authorization required' });
	}

	const user = await User.findById(userId).select('email stripeCustomerId').lean();
	if (!user) return res.status(401).json({ success: false, message: 'User not found' });

	const successUrl = buildRedirectUrl({ type: 'success' });
	const cancelUrl = buildRedirectUrl({ type: 'cancel' });
	if (!successUrl || !cancelUrl) {
		return res.status(500).json({ success: false, message: 'CLIENT_URL is not configured' });
	}

	const mode = pricingPlan.priceType === 'one-time' ? 'payment' : 'subscription';
	void recordAdminActivity({ type: mode === 'subscription' ? 'subscription_checkout_started' : 'token_checkout_started', userId, resourceId: String(pricingPlan._id), provider: 'stripe' });
	const session = await stripe.checkout.sessions.create({
		payment_method_types: ['card'],
		mode,
		line_items: [{ price: priceId, quantity: 1 }],
		success_url: successUrl,
		cancel_url: cancelUrl,
		client_reference_id: userId,
		...(user?.stripeCustomerId
			? { customer: user.stripeCustomerId }
			: user?.email
				? { customer_email: user.email }
				: {}),
		metadata: {
			userId,
			priceId,
			planId: String(pricingPlan._id),
			// When tokenAmount is set, we treat this as a token pack purchase (one-time)
			tokenAmount: pricingPlan.tokenAmount != null ? String(pricingPlan.tokenAmount) : '',
		},
	});
	return res.status(200).json({ success: true,url: session.url });
}

export const fetchAllPricingPlans = async (req, res) => {
	const plans = await Payment.find({}).sort({ order: 1 });
	return res.status(200).json({ success: true,message:"Fetch successful!", data: plans });
}

export const handleStripeWebhook = async (req, res) => {
	let event;
	const sig = req.headers['stripe-signature'];

	if (webhookSecret && sig && req.rawBody) {
		try {
			event = stripe.webhooks.constructEvent(req.rawBody, sig, webhookSecret);
		} catch (err) {
			return res.status(400).send(`Webhook Error: ${err.message}`);
		}
	} else {
		// Fallback (no signature verification). Works for local testing.
		event = req.body;
	}

	try {
		if (event?.id) {
			const existing = await StripeWebhookEvent.findOne({ eventId: event.id }).lean();
			if (existing) return res.json({ received: true, deduped: true });
			await StripeWebhookEvent.create({ eventId: event.id, type: event.type });
		}

		switch (event?.type) {
			case 'checkout.session.completed': {
				const session = event.data?.object;
				await applyCheckoutSession(session);
				break;
			}
			case 'checkout.session.async_payment_succeeded': {
				// For async payment methods, session.completed can arrive before payment is actually paid.
				// This event fires when the payment succeeds, so we fulfill token packs here too.
				const session = event.data?.object;
				await applyCheckoutSession(session);
				break;
			}
			case 'invoice.paid': {
				const invoice = event.data?.object;
				await applyInvoicePaid(invoice);
				break;
			}
			case 'customer.subscription.updated':
			case 'customer.subscription.deleted': {
				const sub = event.data?.object;
				const customerId = sub?.customer;
				if (!customerId) break;
				const active = sub?.status === 'active' || sub?.status === 'trialing';
				const priceId = sub?.items?.data?.[0]?.price?.id || null;
				const user = await User.findOne({ stripeCustomerId: customerId }).select('_id').lean();
				if (!user?._id) break;
				await User.findByIdAndUpdate(
					user._id,
					{ $set: { hasActiveSubscription: !!active, ...(priceId ? { priceId } : {}) } },
					{ new: false }
				);
				await markUserCacheStale(String(user._id));
				break;
			}
			default:
				break;
		}

		return res.json({ received: true });
	} catch (err) {
		// Avoid Stripe retries exploding logs; respond 200 but record server-side error.
		return res.json({ received: true, error: err?.message || 'webhook error' });
	}
};

export const syncCheckoutSession = async (req, res) => {
	const userId = req.user?.id;
	if (!userId) return res.status(401).json({ success: false, message: 'Authorization required' });

	const sessionId = req.body?.sessionId;
	if (!sessionId) return res.status(400).json({ success: false, message: 'sessionId is required' });

	try {
		const session = await stripe.checkout.sessions.retrieve(sessionId);
		const resolvedUserId = session?.metadata?.userId || session?.client_reference_id;
		if (!resolvedUserId || String(resolvedUserId) !== String(userId)) {
			return res.status(403).json({ success: false, message: 'Session does not belong to this user' });
		}

		const dedupeId = `manual_sync:${sessionId}`;
		const existing = await StripeWebhookEvent.findOne({ eventId: dedupeId }).lean();
		if (existing) return res.json({ success: true, deduped: true });
		await StripeWebhookEvent.create({ eventId: dedupeId, type: 'manual.sync' });

		await applyCheckoutSession(session);

		// For subscriptions, also attempt to apply the latest invoice token grant immediately.
		if (session?.mode === 'subscription' && session?.subscription) {
			try {
				const subscription = await stripe.subscriptions.retrieve(session.subscription, { expand: ['latest_invoice'] });
				const latestInvoice = subscription?.latest_invoice;
				console.log("Fetched subscription for manual sync:", { subscription, latestInvoice });
				if (latestInvoice && latestInvoice?.status === 'paid') {
					await applyInvoicePaid(latestInvoice);
				}
			} catch {
				// Best-effort; webhook will still fulfill.
				logger.warn(`Failed to apply latest invoice for subscription ${session.subscription} during manual sync`);
			}
		}
		return res.json({ success: true });
	} catch (err) {
		return res.status(400).json({ success: false, message: err?.message || 'Failed to sync checkout session' });
	}
};
