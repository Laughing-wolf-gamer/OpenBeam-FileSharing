import express from "express";
import { checkoutIntent } from '../middleware/checkoutIntent.middleware.js';
import { rechargeOptions, rechargeStatus } from '../controllers/recharge.controller.js';
import "dotenv/config.js";
import {
	createCheckoutSession as createDodoCheckoutSession,
	fetchAllPricingPlans as fetchDodoPlans,
	syncCheckoutSession as syncDodoCheckoutSession,
	getUserCurrency,
} from "../controllers/payment-controller/dodo.controller.js";
import {
	createCheckoutSession as createStripeCheckoutSession,
	fetchAllPricingPlans as fetchStripePlans,
	syncCheckoutSession as syncStripeCheckoutSession,
} from "../controllers/payment-controller/stripe.controller.js";
import { requireAuth, verifyLoginToken } from "../middleware/authentication.Middleware.js";
import logger from "../lib/winston.utils.js";

const router = express.Router();
router.get('/recharge-options', verifyLoginToken, rechargeOptions);
router.get('/recharge-status', verifyLoginToken, rechargeStatus);

function getPaymentProvider() {
	const raw = String(process.env.PAYMENT_PROVIDER || 'dodo').toLowerCase();
	return raw === 'stripe' ? 'stripe' : 'dodo';
}

function getHandlers() {
	const provider = getPaymentProvider();
	if (provider === 'stripe') {
		return {
			fetchAllPricingPlans: fetchStripePlans,
			createCheckoutSession: createStripeCheckoutSession,
			syncCheckoutSession: syncStripeCheckoutSession,
		};
	}
	return {
		fetchAllPricingPlans: fetchDodoPlans,
		createCheckoutSession: createDodoCheckoutSession,
		syncCheckoutSession: syncDodoCheckoutSession,
	};
}

router.get('/plans', (req, res, next) => {
	const { fetchAllPricingPlans } = getHandlers();
	return fetchAllPricingPlans(req, res, next);
});

// Detect user's regional currency and return exchange rate vs. the base store currency.
// No auth required — used for display purposes only.
router.get('/user-currency', (req, res, next) => {
	return getUserCurrency(req, res, next);
});
router.post('/create-checkout-session', verifyLoginToken, checkoutIntent, (req, res, next) => {
	const { createCheckoutSession } = getHandlers();
	logger.info(`Creating checkout session for user ${req.user.id} with provider ${getPaymentProvider()}`);
	return createCheckoutSession(req, res, next);
});
router.post('/sync-checkout', verifyLoginToken, (req, res, next) => {
	const { syncCheckoutSession } = getHandlers();
	return syncCheckoutSession(req, res, next);
});
export default router;
