import express from 'express';
import { getCookieCategories, getConsentStatus, saveOrUpdateConsent, withdrawConsent } from '../controllers/cookieConsent.controller.js';
import { parseUserFromToken } from '../middleware/authentication.Middleware.js';

const router = express.Router();
router.use(parseUserFromToken)

router.get('/categories', getCookieCategories);
router.get('/status', getConsentStatus);
router.post('/save', saveOrUpdateConsent);
router.post('/withdraw', withdrawConsent);

export default router;
