import express from "express";
import { fetchAllPricingPlans } from "../controllers/payment-controller/stripe.controller.js";

const router = express.Router();

router.get('/plans', fetchAllPricingPlans);
// router.post('/create-checkout-session', createCheckoutSession);
export default router;