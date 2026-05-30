import 'dotenv/config';
import crypto from 'node:crypto';
import axios from 'axios';
import Payment from '../../models/payment.model.js';
import User from '../../models/user.model.js';
import redis from '../../lib/connectRed.js';
import logger from '../../lib/winston.utils.js';
import PaymentOrder from '../../models/paymentOrder.model.js';
import CashfreeWebhookEvent from '../../models/cashfreeWebhookEvent.model.js';

function getClientOrigin() {
	const raw = process.env.CLIENT_URL;
	if (!raw) return null;
	try {
		return new URL(raw).origin;
	} catch {
		return null;
	}
}

function getApiBaseUrl() {
	const explicit = process.env.CASHFREE_BASE_URL;
	if (explicit) return String(explicit).replace(/\/+$/, '');
	const env = String(process.env.CASHFREE_ENV || process.env.NODE_ENV || 'sandbox').toLowerCase();
	const isProd = env === 'production' || env === 'prod' || env === 'live';
	return isProd ? 'https://api.cashfree.com/pg' : 'https://sandbox.cashfree.com/pg';
}

function getCashfreeHeaders() {
	const clientId = process.env.CASHFREE_API_KEY;
	const clientSecret = process.env.CASHFREE_SECRET_KEY;
	const apiVersion = process.env.CASHFREE_API_VERSION || '2023-08-01';
	if (!clientId || !clientSecret) {
		const err = new Error('Cashfree API keys are not configured');
		err.statusCode = 500;
		throw err;
	}
	return {
		'Content-Type': 'application/json',
		'x-client-id': clientId,
		'x-client-secret': clientSecret,
		'x-api-version': apiVersion,
	};
}

async function markUserCacheStale(userId) {
	if (!userId) return;
	await redis.del(`user:${userId}`).catch(() => {});
}

function safeCompare(a, b) {
	try {
		const ab = Buffer.from(String(a));
		const bb = Buffer.from(String(b));
		if (ab.length !== bb.length) return false;
		return crypto.timingSafeEqual(ab, bb);
	} catch {
		return false;
	}
}

function computeHmac(secret, rawBody, encoding) {
	return crypto.createHmac('sha256', secret).update(rawBody).digest(encoding);
}

function verifyCashfreeWebhook(req) {
	const secret = process.env.CASHFREE_WEBHOOK_SECRET;
	if (!secret) {
		// No secret configured => allow (useful for local dev)
		return true;
	}

	const sig =
		req.headers['x-webhook-signature'] ||
		req.headers['x-cf-signature'] ||
		req.headers['x-cashfree-signature'] ||
		req.headers['x-signature'];

	if (!sig || !req.rawBody) {
		// In production, require signature if secret exists
		return String(process.env.NODE_ENV || '').toLowerCase() !== 'production';
	}

	const provided = String(sig).trim();
	const expectedBase64 = computeHmac(secret, req.rawBody, 'base64');
	const expectedHex = computeHmac(secret, req.rawBody, 'hex');
	return safeCompare(provided, expectedBase64) || safeCompare(provided, expectedHex);
}

async function tryCreateDedupe(eventId, type, orderId) {
	if (!eventId) return false;
	try {
		await CashfreeWebhookEvent.create({ eventId, type: type || 'dedupe', orderId: orderId || '' });
		return true;
	} catch (err) {
		if (err?.code === 11000) return false;
		throw err;
	}
}

function normalizeOrderStatus(status) {
	const s = String(status || '').toUpperCase();
	// Cashfree typically uses PAID/ACTIVE (varies by API versions). Treat PAID/SUCCESS as paid.
	if (s === 'PAID' || s === 'SUCCESS' || s === 'COMPLETED') return 'PAID';
	if (s === 'FAILED' || s === 'CANCELLED' || s === 'CANCELED') return 'FAILED';
	if (s) return s;
	return 'UNKNOWN';
}

async function applyPaidOrder(orderId, orderData) {
	if (!orderId) return;

	const status = normalizeOrderStatus(orderData?.order_status || orderData?.orderStatus || orderData?.status);
	if (status !== 'PAID') return;

	// Atomic "apply once" latch to prevent double-crediting across concurrent webhooks/syncs.
	const order = await PaymentOrder.findOneAndUpdate(
		{ provider: 'cashfree', orderId, applied: false },
		{ $set: { applied: true, appliedAt: new Date(), status: 'paid', meta: { paidOrder: orderData || {} } } },
		{ new: true }
	);
	if (!order) return;

	const tokenAmount = Number(order.tokenAmount || 0);
	if (Number.isFinite(tokenAmount) && tokenAmount > 0) {
		await User.updateOne(
			{ _id: order.userId },
			{ $inc: { tokenBalance: tokenAmount, tokensPurchased: tokenAmount } }
		);
		await markUserCacheStale(String(order.userId));
	}
}

export const fetchAllPricingPlans = async (req, res) => {
	const plans = await Payment.find({}).sort({ order: 1 });
	return res.status(200).json({ success: true, message: 'Fetch successful!', data: plans });
};

export const createCheckoutSession = async (req, res) => {
	// Kept the endpoint name for backwards-compat with existing frontend.
	const { planId, customerPhone } = req.body || {};
	if (!planId) {
		return res.status(400).json({ success: false, message: 'planId is required' });
	}

	const userId = req.user?.id;
	if (!userId) {
		return res.status(401).json({ success: false, message: 'Authorization required' });
	}

	const plan = await Payment.findById(planId).lean();
	if (!plan) {
		return res.status(400).json({ success: false, message: 'Pricing plan not found' });
	}

	if (plan.priceType !== 'one-time') {
		return res.status(400).json({
			success: false,
			message: 'Cashfree subscriptions are not implemented yet. Please use token packs (one-time) only.',
			code: 'CASHFREE_SUBSCRIPTIONS_NOT_SUPPORTED',
		});
	}

	const user = await User.findById(userId).select('name email').lean();
	if (!user?.email) {
		return res.status(400).json({ success: false, message: 'User email is required for payment' });
	}

	const amount = Number(plan.price);
	if (!Number.isFinite(amount) || amount <= 0) {
		return res.status(400).json({ success: false, message: 'Invalid plan amount' });
	}

	const currency = String(process.env.CASHFREE_CURRENCY || 'INR').toUpperCase();
	const baseUrl = getApiBaseUrl();
	const origin = getClientOrigin();
	if (!origin) {
		return res.status(500).json({ success: false, message: 'CLIENT_URL is not configured' });
	}

	const apiUrl = String(process.env.API_URL || '').replace(/\/+$/, '');
	if (!apiUrl) {
		return res.status(500).json({ success: false, message: 'API_URL is not configured' });
	}

	const orderId = `ob_${userId}_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;

	await PaymentOrder.create({
		provider: 'cashfree',
		orderId,
		userId,
		planId: plan._id,
		amount,
		currency,
		tokenAmount: Number(plan.tokenAmount || 0),
		status: 'created',
		meta: { planName: plan.name },
	});

	const returnUrl = `${origin}/pricing?checkout=success&order_id=${encodeURIComponent(orderId)}`;
	const notifyUrl = `${apiUrl}/api/webhooks/cashfree`;

	const body = {
		order_id: orderId,
		order_amount: amount,
		order_currency: currency,
		customer_details: {
			customer_id: String(userId),
			customer_email: user.email,
			// Cashfree often expects a phone for certain payment methods.
			// We accept it from frontend; if missing, still attempt order creation.
			...(customerPhone ? { customer_phone: String(customerPhone) } : {}),
			...(user?.name ? { customer_name: user.name } : {}),
		},
		order_meta: {
			return_url: returnUrl,
			notify_url: notifyUrl,
		},
		order_note: plan.name,
	};

	try {
		const { data } = await axios.post(`${baseUrl}/orders`, body, {
			headers: getCashfreeHeaders(),
			timeout: 15000,
		});

		const paymentSessionId = data?.payment_session_id || data?.paymentSessionId;
		if (!paymentSessionId) {
			return res.status(502).json({ success: false, message: 'Cashfree did not return a payment_session_id' });
		}

		await PaymentOrder.updateOne(
			{ provider: 'cashfree', orderId },
			{ $set: { status: 'session_created', meta: { planName: plan.name, createOrderResponse: data } } }
		);

		return res.status(200).json({
			success: true,
			provider: 'cashfree',
			orderId,
			paymentSessionId,
			returnUrl,
		});
	} catch (err) {
		logger.error('Cashfree order creation failed:', err?.response?.data || err?.message || err);
		await PaymentOrder.updateOne(
			{ provider: 'cashfree', orderId },
			{ $set: { status: 'create_failed', meta: { planName: plan.name, error: err?.response?.data || err?.message || String(err) } } }
		);
		return res.status(400).json({
			success: false,
			message: err?.response?.data?.message || err?.message || 'Failed to create Cashfree order',
		});
	}
};

export const handleCashfreeWebhook = async (req, res) => {
	// Always respond 200 to avoid webhook retries storming; do server-side logging.
	try {
		const okSig = verifyCashfreeWebhook(req);
		if (!okSig) {
			return res.json({ received: true, error: 'invalid_signature' });
		}

		const payload = req.body || {};
		const orderId = payload?.data?.order?.order_id || payload?.order_id || payload?.orderId;
		const eventType = payload?.type || payload?.event_type || payload?.eventType || 'cashfree.webhook';
		const eventId = payload?.data?.event_id || payload?.event_id || payload?.eventId || `${eventType}:${orderId || 'unknown'}:${Date.now()}`;

		const dedupeOk = await tryCreateDedupe(String(eventId), String(eventType), String(orderId || ''));
		if (!dedupeOk) return res.json({ received: true, deduped: true });

		// Apply payment if order is paid
		const orderData = payload?.data?.order || payload?.data || payload;
		await applyPaidOrder(String(orderId || ''), orderData);

		return res.json({ received: true });
	} catch (err) {
		logger.error('Cashfree webhook error:', err?.message || err);
		return res.json({ received: true, error: err?.message || 'webhook_error' });
	}
};

export const syncCheckoutSession = async (req, res) => {
	// Kept name for backwards-compat; now syncs Cashfree order.
	const userId = req.user?.id;
	if (!userId) return res.status(401).json({ success: false, message: 'Authorization required' });

	const orderId = req.body?.orderId || req.body?.order_id;
	if (!orderId) return res.status(400).json({ success: false, message: 'orderId is required' });

	const order = await PaymentOrder.findOne({ provider: 'cashfree', orderId: String(orderId) }).lean();
	if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
	if (String(order.userId) !== String(userId)) {
		return res.status(403).json({ success: false, message: 'Order does not belong to this user' });
	}

	const dedupeId = `manual_sync:${orderId}`;
	const dedupeOk = await tryCreateDedupe(dedupeId, 'manual.sync', String(orderId));
	if (!dedupeOk) return res.json({ success: true, deduped: true });

	try {
		const baseUrl = getApiBaseUrl();
		const { data } = await axios.get(`${baseUrl}/orders/${encodeURIComponent(String(orderId))}`, {
			headers: getCashfreeHeaders(),
			timeout: 15000,
		});

		await applyPaidOrder(String(orderId), data);
		return res.json({ success: true, data });
	} catch (err) {
		return res.status(400).json({ success: false, message: err?.response?.data?.message || err?.message || 'Failed to sync order' });
	}
};
