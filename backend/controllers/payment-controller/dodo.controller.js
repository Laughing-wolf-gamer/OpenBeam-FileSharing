import 'dotenv/config';
import { grantPaymentTokens } from '../../lib/paymentTokenGrant.js';
import { minorToMajor, receiptDetails } from '../../lib/recharge.js';

export async function getRechargePrice(plan) {
    const product = await getDodoClient().products.retrieve(plan.priceId);
    const price = product.price;
    if (price?.type !== 'one_time_price' || price.pay_what_you_want || !Number.isFinite(price.price)) return null;
    return { value: minorToMajor(price.price * (1 - Number(price.discount || 0) / 100), price.currency), currency: price.currency };
}
import { recordAdminActivity } from '../../lib/adminActivity.js';
import crypto from 'node:crypto';
import https from 'node:https';
import DodoPayments from 'dodopayments';
import Payment from '../../models/payment.model.js';
import User from '../../models/user.model.js';
import redis from '../../lib/connectRed.js';
import logger from '../../lib/winston.utils.js';
import PaymentOrder from '../../models/paymentOrder.model.js';
import DodoWebhookEvent from '../../models/dodoWebhookEvent.model.js';

import { Webhook } from 'standardwebhooks';

const COUNTRY_CURRENCY = {
	AF:'AFN',AL:'ALL',DZ:'DZD',AO:'AOA',AR:'ARS',AM:'AMD',AU:'AUD',AT:'EUR',
	AZ:'AZN',BS:'BSD',BH:'BHD',BD:'BDT',BY:'BYN',BE:'EUR',BZ:'BZD',BJ:'XOF',
	BT:'BTN',BO:'BOB',BA:'BAM',BW:'BWP',BR:'BRL',BN:'BND',BG:'BGN',BF:'XOF',
	BI:'BIF',CV:'CVE',KH:'KHR',CM:'XAF',CA:'CAD',CF:'XAF',TD:'XAF',CL:'CLP',
	CN:'CNY',CO:'COP',KM:'KMF',CD:'CDF',CG:'XAF',CR:'CRC',CI:'XOF',HR:'EUR',
	CU:'CUP',CY:'EUR',CZ:'CZK',DK:'DKK',DJ:'DJF',DO:'DOP',EC:'USD',EG:'EGP',
	SV:'USD',GQ:'XAF',ER:'ERN',EE:'EUR',SZ:'SZL',ET:'ETB',FJ:'FJD',FI:'EUR',
	FR:'EUR',GA:'XAF',GM:'GMD',GE:'GEL',DE:'EUR',GH:'GHS',GR:'EUR',GT:'GTQ',
	GN:'GNF',GW:'XOF',GY:'GYD',HT:'HTG',HN:'HNL',HK:'HKD',HU:'HUF',IS:'ISK',
	IN:'INR',ID:'IDR',IR:'IRR',IQ:'IQD',IE:'EUR',IL:'ILS',IT:'EUR',JM:'JMD',
	JP:'JPY',JO:'JOD',KZ:'KZT',KE:'KES',KP:'KPW',KR:'KRW',KW:'KWD',KG:'KGS',
	LA:'LAK',LV:'EUR',LB:'LBP',LS:'LSL',LR:'LRD',LY:'LYD',LT:'EUR',LU:'EUR',
	MO:'MOP',MG:'MGA',MW:'MWK',MY:'MYR',MV:'MVR',ML:'XOF',MT:'EUR',MR:'MRU',
	MU:'MUR',MX:'MXN',MD:'MDL',MN:'MNT',ME:'EUR',MA:'MAD',MZ:'MZN',MM:'MMK',
	NA:'NAD',NP:'NPR',NL:'EUR',NZ:'NZD',NI:'NIO',NE:'XOF',NG:'NGN',NO:'NOK',
	OM:'OMR',PK:'PKR',PA:'PAB',PG:'PGK',PY:'PYG',PE:'PEN',PH:'PHP',PL:'PLN',
	PT:'EUR',QA:'QAR',RO:'RON',RU:'RUB',RW:'RWF',SA:'SAR',SN:'XOF',RS:'RSD',
	SL:'SLE',SG:'SGD',SK:'EUR',SI:'EUR',SO:'SOS',ZA:'ZAR',SS:'SSP',ES:'EUR',
	LK:'LKR',SD:'SDG',SR:'SRD',SE:'SEK',CH:'CHF',SY:'SYP',TW:'TWD',TJ:'TJS',
	TZ:'TZS',TH:'THB',TL:'USD',TG:'XOF',TT:'TTD',TN:'TND',TR:'TRY',TM:'TMT',
	UG:'UGX',UA:'UAH',AE:'AED',GB:'GBP',US:'USD',UY:'UYU',UZ:'UZS',VE:'VES',
	VN:'VND',YE:'YER',ZM:'ZMW',ZW:'ZWL',
};

function getCountryFromRequest(req) {
	// Most CDNs set one of these headers:
	const cfCountry = req.headers['cf-ipcountry'];
	if (cfCountry && cfCountry !== 'XX' && cfCountry !== 'T1') return String(cfCountry).toUpperCase();
	const vercelCountry = req.headers['x-vercel-ip-country'];
	if (vercelCountry) return String(vercelCountry).toUpperCase();
	const forwardedCountry = req.headers['x-country'];
	if (forwardedCountry) return String(forwardedCountry).toUpperCase();
	return null;
}

function getClientIp(req) {
	const forwarded = req.headers['x-forwarded-for'];
	if (forwarded) return String(forwarded).split(',')[0].trim();
	return req.socket?.remoteAddress || req.connection?.remoteAddress || null;
}

// Fetch exchange rate: base → target. Uses frankfurter.app (free, no key required).
// Result cached in Redis for 12 hours to avoid hammering the service.
async function getExchangeRate(base, target) {
	if (!base || !target) return 1;
	const b = String(base).toUpperCase();
	const t = String(target).toUpperCase();
	if (b === t) return 1;

	const cacheKey = `exchange:${b}:${t}`;
	try {
		const cached = await redis.get(cacheKey);
		if (cached) return Number(cached);
	} catch { /* non-fatal */ }

	return new Promise((resolve) => {
		const url = `https://api.frankfurter.app/latest?from=${b}&to=${t}`;
		const req = https.get(url, { timeout: 5000 }, (res) => {
			let raw = '';
			res.on('data', (chunk) => { raw += chunk; });
			res.on('end', async () => {
				try {
					const json = JSON.parse(raw);
					const rate = json?.rates?.[t];
					if (rate && Number.isFinite(Number(rate))) {
						const r = Number(rate);
						await redis.setex(cacheKey, 43200, String(r)).catch(() => {});
						resolve(r);
					} else {
						resolve(1);
					}
				} catch {
					resolve(1);
				}
			});
		});
		req.on('error', () => resolve(1));
		req.on('timeout', () => { req.destroy(); resolve(1); });
	});
}

// Resolve country code via ip-api.com (free, no key, 45 req/min for non-commercial).
// Only called when CDN headers are absent (local dev, self-hosted without CDN).
async function resolveCountryFromIp(ip) {
	if (!ip || ip === '::1' || ip === '127.0.0.1' || ip.startsWith('192.168.') || ip.startsWith('10.')) {
		return null;
	}
	const cacheKey = `geo:${ip}`;
	try {
		const cached = await redis.get(cacheKey);
		if (cached) return String(cached).toUpperCase();
	} catch { /* non-fatal */ }

	return new Promise((resolve) => {
		const url = `https://ip-api.com/json/${encodeURIComponent(ip)}?fields=countryCode`;
		const req = https.get(url, { timeout: 4000 }, (res) => {
			let raw = '';
			res.on('data', (c) => { raw += c; });
			res.on('end', async () => {
				try {
					const json = JSON.parse(raw);
					const code = json?.countryCode;
					if (code) {
						await redis.setex(cacheKey, 3600, String(code).toUpperCase()).catch(() => {});
						resolve(String(code).toUpperCase());
					} else {
						resolve(null);
					}
				} catch {
					resolve(null);
				}
			});
		});
		req.on('error', () => resolve(null));
		req.on('timeout', () => { req.destroy(); resolve(null); });
	});
}

export const getUserCurrency = async (req, res) => {
	const baseCurrency = String(process.env.DODO_CURRENCY || 'INR').toUpperCase();

	let country = getCountryFromRequest(req);
	if (!country) {
		const ip = getClientIp(req);
		country = await resolveCountryFromIp(ip);
	}

	const targetCurrency = (country && COUNTRY_CURRENCY[country]) ? COUNTRY_CURRENCY[country] : baseCurrency;

	let rate = 1;
	try {
		rate = await getExchangeRate(baseCurrency, targetCurrency);
	} catch {
		rate = 1;
	}

	return res.json({
		success: true,
		baseCurrency,
		currency: targetCurrency,
		country: country || null,
		rate: Number.isFinite(rate) ? rate : 1,
	});
};


function getClientOrigin() {
	const raw = process.env.CLIENT_URL;
	if (!raw) return null;
	try {
		return new URL(raw).origin;
	} catch {
		return null;
	}
}

function normalizeDodoEnvironment() {
	const raw = String(process.env.DODO_PAYMENTS_ENV || process.env.NODE_ENV || 'development').toLowerCase();
	if (raw === 'production' || raw === 'prod' || raw === 'live' || raw === 'live_mode') {
		return 'live_mode';
	}
	return 'test_mode';
}

function getDodoClient() {
	const apiKey = process.env.DODO_PAYMENTS_API_KEY;
	if (!apiKey) {
		const err = new Error('Dodo Payments API key is not configured');
		err.statusCode = 500;
		throw err;
	}
	logger.info(`Initializing Dodo client in ${normalizeDodoEnvironment()} environment`);

	return new DodoPayments({
		bearerToken: apiKey,
		environment: normalizeDodoEnvironment(),
	});
}

async function markUserCacheStale(userId) {
	if (!userId) return;
	await redis.del(`user:${userId}`).catch(() => {});
	await redis.del(`user:tokens:${userId}`).catch(() => {});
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

async function verifyDodoWebhookSignature(req) {
	const secret = process.env.DODO_PAYMENTS_WEBHOOK_SECRET || process.env.DODO_WEBHOOK_KEY;
	if (!secret) {
		return String(process.env.NODE_ENV || '').toLowerCase() !== 'production';
	}

	const webhookId = req.headers['webhook-id'];
	const webhookSignature = req.headers['webhook-signature'];
	const webhookTimestamp = req.headers['webhook-timestamp'];
	const rawBody = req.rawBody ? req.rawBody.toString('utf8') : '';

	if (!webhookId || !webhookSignature || !webhookTimestamp || !rawBody) {
		return false;
	}

	try {
		const verifier = new Webhook(secret);
		await verifier.verify(rawBody, {
			'webhook-id': String(webhookId),
			'webhook-signature': String(webhookSignature),
			'webhook-timestamp': String(webhookTimestamp),
		});
		return true;
	} catch {
		return false;
	}
}

async function tryCreateDedupe(eventId, type, orderId, paymentId) {
	if (!eventId) return false;
	try {
		await DodoWebhookEvent.create({
			eventId,
			type: type || 'dedupe',
			orderId: orderId || '',
			paymentId: paymentId || '',
		});
		return true;
	} catch (err) {
		if (err?.code === 11000) return false;
		throw err;
	}
}

function normalizePaymentStatus(status) {
	const s = String(status || '').toLowerCase();
	if (s === 'paid' || s === 'succeeded' || s === 'success' || s === 'completed') return 'PAID';
	if (s === 'failed' || s === 'cancelled' || s === 'canceled') return 'FAILED';
	if (s) return s.toUpperCase();
	return 'UNKNOWN';
}

function normalizeSubscriptionStatus(status) {
	const s = String(status || '').toLowerCase();
	if (!s) return 'UNKNOWN';
	if (['active', 'trialing', 'trial'].includes(s)) return 'ACTIVE';
	if (['failed', 'cancelled', 'canceled', 'expired', 'inactive', 'past_due', 'unpaid', 'suspended'].includes(s)) {
		return 'INACTIVE';
	}
	return 'UNKNOWN';
}

function inferSubscriptionStateFromEventType(eventType) {
	const t = String(eventType || '').toLowerCase();
	if (!t) return 'UNKNOWN';
	if (
		t.includes('subscription') &&
		(t.includes('failed') || t.includes('cancel') || t.includes('delete') || t.includes('expire') || t.includes('past_due') || t.includes('unpaid'))
	) {
		return 'INACTIVE';
	}
	if (
		t.includes('subscription') &&
		(t.includes('active') || t.includes('trial') || t.includes('renew') || t.includes('resume') || t.includes('created') || t.includes('started'))
	) {
		return 'ACTIVE';
	}
	return 'UNKNOWN';
}

function normalizeSubscriptionType(value, fallback = 'monthly') {
	const raw = String(value || '').trim().toLowerCase();
	if (['monthly', 'month', 'mo'].includes(raw)) return 'monthly';
	if (['yearly', 'year', 'annual', 'annually', 'yr'].includes(raw)) return 'yearly';
	return fallback;
}

function extractPayloadInfo(payload) {
	const eventType = String(payload?.type || payload?.event_type || payload?.eventType || 'dodo.webhook');
	const data = payload?.data || payload || {};
	const paymentNode = data?.payment || data;
	const subscriptionNode = data?.subscription || payload?.subscription || {};
	const customerNode = data?.customer || paymentNode?.customer || subscriptionNode?.customer || {};
	const metadata = paymentNode?.metadata || data?.metadata || payload?.metadata || {};

	const paymentId =
		paymentNode?.payment_id ||
		paymentNode?.id ||
		data?.payment_id ||
		data?.paymentId ||
		payload?.payment_id ||
		payload?.paymentId ||
		'';

	const orderId =
		metadata?.orderId ||
		metadata?.order_id ||
		data?.order_id ||
		data?.orderId ||
		paymentNode?.order_id ||
		paymentNode?.orderId ||
		'';

	const status =
		paymentNode?.status ||
		subscriptionNode?.status ||
		data?.status ||
		payload?.status ||
		'';

	const customerEmail =
		customerNode?.email ||
		data?.customer_email ||
		paymentNode?.customer_email ||
		payload?.customer_email ||
		'';

	const customerId =
		customerNode?.customer_id ||
		customerNode?.id ||
		subscriptionNode?.customer_id ||
		paymentNode?.customer_id ||
		'';

	return {
		eventType,
		paymentId: String(paymentId || ''),
		orderId: String(orderId || ''),
		status,
		metadata,
		customerEmail: String(customerEmail || ''),
		customerId: String(customerId || ''),
		raw: payload,
	};
}

async function resolveUserForSubscriptionLifecycle(parsed, orderDoc) {
	const directUserId = String(parsed?.metadata?.userId || parsed?.metadata?.user_id || '');
	if (directUserId) return directUserId;

	if (orderDoc?.userId) return String(orderDoc.userId);

	const email = String(parsed?.customerEmail || '').toLowerCase().trim();
	if (email) {
		const user = await User.findOne({ email }).select('_id').lean();
		if (user?._id) return String(user._id);
	}

	return '';
}

async function applySubscriptionLifecycle(parsed, orderDoc = null) {
	if (!parsed) return;

	let state = normalizeSubscriptionStatus(parsed?.status);
	if (state === 'UNKNOWN') {
		state = inferSubscriptionStateFromEventType(parsed?.eventType);
	}
	if (state === 'UNKNOWN') return;

	const userId = await resolveUserForSubscriptionLifecycle(parsed, orderDoc);
	if (!userId) return;

	const nextActive = state === 'ACTIVE';
	const nextPriceId = String(parsed?.metadata?.priceId || parsed?.metadata?.price_id || '').trim();
	const nextSubscriptionType = normalizeSubscriptionType(
		parsed?.metadata?.subscriptionType || parsed?.metadata?.billingPeriod,
		'monthly'
	);

	await User.updateOne(
		{ _id: userId },
		{
			$set: {
				hasActiveSubscription: nextActive,
				...(nextActive && nextPriceId ? { priceId: nextPriceId } : {}),
				...(nextActive ? { subscriptionBillingPeriod: nextSubscriptionType } : {}),
				...(!nextActive ? { priceId: null } : {}),
				...(!nextActive ? { subscriptionBillingPeriod: null } : {}),
			},
		}
	);
	await markUserCacheStale(userId);
}

async function findOrderForPayload(orderId, paymentId) {
	if (orderId) {
		return PaymentOrder.findOne({ provider: 'dodo', orderId });
	}
	if (paymentId) {
		return PaymentOrder.findOne({ provider: 'dodo', 'meta.paymentId': paymentId });
	}
	return null;
}

async function applyPaidOrder(orderDoc, details = {}) {
	if (!orderDoc?.orderId) return;

	const status = normalizePaymentStatus(details?.status);
	if (status !== 'PAID') return;

	const plan = await Payment.findById(orderDoc.planId)
		.select('priceType tokenGrantCadence tokenAmount priceId prodPriceId')
		.lean();
	if (!plan) return;

	const order = await PaymentOrder.findOne(
		{ provider: 'dodo', orderId: orderDoc.orderId, applied: false },
	);
	if (!order) return;

	const isRecurringPlan = String(plan.priceType || '').toLowerCase() !== 'one-time';
	if (isRecurringPlan) {
		const selectedPriceId = String(order?.meta?.selectedPriceId || order?.meta?.productId || plan?.priceId || '').trim();
		const selectedSubscriptionType = normalizeSubscriptionType(
			order?.meta?.subscriptionType,
			selectedPriceId && selectedPriceId === String(plan?.prodPriceId || '').trim() ? 'yearly' : 'monthly'
		);
		await User.updateOne(
			{ _id: order.userId },
			{
				$set: {
					hasActiveSubscription: true,
					...(selectedPriceId ? { priceId: selectedPriceId } : {}),
					subscriptionBillingPeriod: selectedSubscriptionType,
				},
			}
		);
	}

	const cadence = String(plan.tokenGrantCadence || '').toLowerCase();
	const shouldGrantTokens =
		!isRecurringPlan || cadence === 'once' || cadence === 'billing-cycle';
	const tokenAmount = Number(order.tokenAmount ?? plan.tokenAmount ?? 0);
	if (shouldGrantTokens && Number.isFinite(tokenAmount) && tokenAmount > 0) {
		await grantPaymentTokens(order.userId, tokenAmount, `dodo:order:${order.orderId}`);
	}
	await PaymentOrder.updateOne({ _id: order._id }, { $set: { applied: true, appliedAt: new Date(), status: 'paid', 'meta.paymentId': details?.paymentId || order.meta?.paymentId || '', 'meta.paidPayload': details?.raw || details || {} } });
	await markUserCacheStale(String(order.userId));
}

export const fetchAllPricingPlans = async (req, res) => {
	const plans = await Payment.find({}).sort({ order: 1 });
	return res.status(200).json({ success: true, message: 'Fetch successful!', data: plans });
};

export const createCheckoutSession = async (req, res) => {
	const { planId, paymentCurrency, subscriptionType } = req.body || {};
	if (!planId) {
		return res.status(400).json({ success: false, message: 'planId is required' });
	}

	const userId = req.user?.id;
	logger.info(`Initiating checkout session creation for user ${userId} and plan ${planId}`);
	if (!userId) {
		return res.status(401).json({ success: false, message: 'Authorization required' });
	}

	const plan = await Payment.findById(planId).lean();
	if (!plan) {
		return res.status(400).json({ success: false, message: 'Pricing plan not found' });
	}
	if (plan.visible === false) return res.status(400).json({ success: false, message: 'Plan unavailable' });

	const isRecurringPlan = String(plan?.priceType || '').toLowerCase() !== 'one-time';
	const requestedSubscriptionType = normalizeSubscriptionType(subscriptionType, normalizeSubscriptionType(plan?.billingPeriod, 'monthly'));
	const monthlyProductId = String(plan?.priceId || '').trim();
	const yearlyProductId = String(plan?.prodPriceId || '').trim();

	let productId = monthlyProductId;
	if (isRecurringPlan && requestedSubscriptionType === 'yearly') {
		productId = yearlyProductId;
	}

	if (!productId) {
		const missingField = isRecurringPlan && requestedSubscriptionType === 'yearly' ? 'prodPriceId' : 'priceId';
		return res.status(400).json({
			success: false,
			message: `This plan is missing Dodo product mapping. Please set Payment.${missingField} to a Dodo product_id.`,
		});
	}

	const user = await User.findById(userId).select('name email').lean();
	if (!user?.email) {
		return res.status(400).json({ success: false, message: 'User email is required for payment' });
	}

	const origin = getClientOrigin();
	if (!origin) {
		return res.status(500).json({ success: false, message: 'CLIENT_URL is not configured' });
	}

	const amount = Number(plan.price);
	if (!Number.isFinite(amount) || amount <= 0) {
		return res.status(400).json({ success: false, message: 'Invalid plan amount' });
	}

	const orderId = `ob_${userId}_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
	void recordAdminActivity({ type: isRecurringPlan ? 'subscription_checkout_started' : 'token_checkout_started', userId, resourceId: String(plan._id), provider: 'dodo' });

	await PaymentOrder.create({
		provider: 'dodo',
		orderId,
		userId,
		planId: plan._id,
		amount,
		currency: String(process.env.DODO_CURRENCY || 'INR').toUpperCase(),
		tokenAmount: Number(plan.tokenAmount || 0),
		status: 'created',
		meta: {
			planName: plan.name,
			purchaseKind: isRecurringPlan ? 'subscription' : 'tokens',
			productId,
			selectedPriceId: productId,
			subscriptionType: requestedSubscriptionType,
		},
	});

	const returnUrl = `${origin}/pricing?checkout=success&order_id=${encodeURIComponent(orderId)}`;

	try {
		const client = getDodoClient();

		// Build checkout session payload; pass payment_currency so Dodo shows the
		// hosted checkout in the user's local currency when available.
		const sessionPayload = {
			product_cart: [{ product_id: productId, quantity: 1 }],
			customer: {
				email: user.email,
				...(user?.name ? { name: user.name } : {}),
			},
			metadata: {
				orderId,
				order_id: orderId,
				userId: String(userId),
				planId: String(plan._id),
				priceId: productId,
				tokenAmount: String(plan.tokenAmount || 0),
				priceType: String(plan.priceType || ''),
				subscriptionType: requestedSubscriptionType,
				billingPeriod: requestedSubscriptionType,
				tokenGrantCadence: String(plan.tokenGrantCadence || ''),
				trialDays: String(plan.trialDays || 0),
			},
			return_url: returnUrl,
		};
		logger.info('Dodo checkout session payload:', sessionPayload);

		// Dodo supports paymentCurrency to display the checkout in the user's local currency.
		const normalizedPayCurrency = String(paymentCurrency || '').trim().toUpperCase();
		if (normalizedPayCurrency && normalizedPayCurrency.length === 3) {
			sessionPayload.payment_currency = normalizedPayCurrency;
		}

		const session = await client.checkoutSessions.create(sessionPayload);
		logger.info(`Dodo checkout session created for order ${orderId}: ${session?.session_id || session?.id || 'unknown_session_id'}`);

		const checkoutUrl = session?.checkout_url || session?.url;
		const sessionId = session?.session_id || session?.id || '';

		if (!checkoutUrl) {
			return res.status(502).json({ success: false, message: 'Dodo did not return a checkout_url' });
		}

		await PaymentOrder.updateOne(
			{ provider: 'dodo', orderId },
			{
				$set: {
					status: 'session_created',
					meta: {
						planName: plan.name,
						purchaseKind: isRecurringPlan ? 'subscription' : 'tokens',
						productId,
						selectedPriceId: productId,
						subscriptionType: requestedSubscriptionType,
						sessionId,
						createSessionResponse: session,
					},
				},
			}
		);

		return res.status(200).json({
			success: true,
			provider: 'dodo',
			orderId,
			sessionId,
			checkoutUrl,
			returnUrl,
		});
	} catch (err) {
		logger.error('Dodo checkout session creation failed:', err);
		await PaymentOrder.updateOne(
			{ provider: 'dodo', orderId },
			{
				$set: {
					status: 'create_failed',
					meta: {
						planName: plan.name,
						productId,
						error: err?.response?.data || err?.message || String(err),
					},
				},
			}
		);
		return res.status(400).json({
			success: false,
			message: err?.response?.data?.message || err?.message || 'Failed to create Dodo checkout session',
		});
	}
};

export const handleDodoWebhook = async (req, res) => {
	try {
		const okSig = await verifyDodoWebhookSignature(req);
		if (!okSig) {
			return res.json({ received: true, error: 'invalid_signature' });
		}

		const payload = req.body || {};
		const webhookId = String(req.headers['webhook-id'] || '');
		const parsed = extractPayloadInfo(payload);
		const eventId = webhookId || `${parsed.eventType}:${parsed.orderId || parsed.paymentId || 'unknown'}:${Date.now()}`;

		const dedupeOk = await tryCreateDedupe(
			String(eventId),
			String(parsed.eventType),
			String(parsed.orderId || ''),
			String(parsed.paymentId || '')
		);
		if (!dedupeOk) return res.json({ received: true, deduped: true });

		const normalized = normalizePaymentStatus(parsed.status);
		const orderDoc = await findOrderForPayload(parsed.orderId, parsed.paymentId);

		if (parsed.eventType === 'payment.succeeded' || normalized === 'PAID') {
			if (orderDoc) {
				await applyPaidOrder(orderDoc, {
					status: parsed.status,
					paymentId: parsed.paymentId,
					raw: parsed.raw,
				});
			}
		}

		await applySubscriptionLifecycle(parsed, orderDoc);

		return res.json({ received: true });
	} catch (err) {
		logger.error('Dodo webhook error:', err?.message || err);
		return res.json({ received: true, error: err?.message || 'webhook_error' });
	}
};

export const syncCheckoutSession = async (req, res) => {
	const userId = req.user?.id;
	if (!userId) return res.status(401).json({ success: false, message: 'Authorization required' });

	const orderId = req.body?.orderId || req.body?.order_id;
	const sessionId = req.body?.sessionId || req.body?.session_id;
	const paymentId = req.body?.paymentId || req.body?.payment_id;

	if (!orderId && !sessionId && !paymentId) {
		return res.status(400).json({ success: false, message: 'orderId, sessionId, or paymentId is required' });
	}

	let order = null;
	if (orderId) {
		order = await PaymentOrder.findOne({ provider: 'dodo', orderId: String(orderId) });
	} else if (sessionId) {
		order = await PaymentOrder.findOne({ provider: 'dodo', 'meta.sessionId': String(sessionId) });
	} else if (paymentId) {
		order = await PaymentOrder.findOne({ provider: 'dodo', 'meta.paymentId': String(paymentId) });
	}

	if (!order) {
		return res.status(404).json({ success: false, message: 'Order not found' });
	}

	if (String(order.userId) !== String(userId)) {
		return res.status(403).json({ success: false, message: 'Order does not belong to this user' });
	}

	if (order.applied) {
		return res.json({ success: true, applied: true, orderId: order.orderId, receipt: receiptDetails(order) });
	}

	try {
		const client = getDodoClient();

		let providerData = null;
		let providerStatus = '';
		let providerPaymentId = String(order?.meta?.paymentId || '');
		const resolvedSessionId = String(order?.meta?.sessionId || '');

		if (providerPaymentId && client?.payments?.retrieve) {
			providerData = await client.payments.retrieve(providerPaymentId);
			providerStatus = providerData?.status || providerData?.payment_status || '';
		}

		if (!providerData && resolvedSessionId && client?.checkoutSessions?.retrieve) {
			providerData = await client.checkoutSessions.retrieve(resolvedSessionId);
			providerStatus =
				providerData?.payment_status ||
				providerData?.status ||
				providerData?.payment?.status ||
				'';
			providerPaymentId =
				providerData?.payment_id ||
				providerData?.payment?.payment_id ||
				providerPaymentId;
		}

		if (providerData) {
			await PaymentOrder.updateOne(
				{ _id: order._id },
				{
					$set: {
						meta: {
							...(order.meta || {}),
							sessionId: resolvedSessionId || order?.meta?.sessionId || '',
							paymentId: providerPaymentId || order?.meta?.paymentId || '',
							syncResponse: providerData,
						},
					},
				}
			);
		}

		await applyPaidOrder(order, {
			status: providerStatus,
			paymentId: providerPaymentId,
			raw: providerData || {},
		});

		const refreshed = await PaymentOrder.findById(order._id).lean();
		return res.json({
			success: true,
			applied: Boolean(refreshed?.applied),
			receipt: refreshed?.applied ? receiptDetails(refreshed) : null,
			orderId: refreshed?.orderId,
			status: refreshed?.status || 'pending',
			canRestart: normalizePaymentStatus(providerStatus) === 'FAILED' || String(providerStatus).toLowerCase() === 'expired',
		});
	} catch (err) {
		return res.status(400).json({ success: false, message: err?.response?.data?.message || err?.message || 'Failed to sync order' });
	}
};
