import express from 'express';
import { handleStripeWebhook } from '../controllers/payment-controller/stripe.controller.js';
import { handleDodoWebhook } from '../controllers/payment-controller/dodo.controller.js';
const router = express.Router();

// Stripe webhook receiver
router.post('/stripe', handleStripeWebhook);

// Dodo webhook receiver
router.post('/dodo', handleDodoWebhook);

// Legacy alias: keep old webhook path working during migration.
router.post('/cashfree', handleDodoWebhook);


export default router;