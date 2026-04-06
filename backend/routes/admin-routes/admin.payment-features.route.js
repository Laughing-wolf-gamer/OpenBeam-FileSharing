import express from 'express';
import { protectAdminRoute } from '../../middleware/authentication.Middleware.js';
import {
	getPaymentFeatures,
	upsertPaymentFeatures,
} from '../../controllers/admin-controllers/admin.payment-features.controller.js';

const router = express.Router();
router.use(protectAdminRoute);

router.get('/', getPaymentFeatures);
router.put('/', upsertPaymentFeatures);

export default router;