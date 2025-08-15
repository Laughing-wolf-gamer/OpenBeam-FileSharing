import express from 'express';
import { getCookieCategories, getConsentStatus, saveOrUpdateConsent, withdrawConsent } from '../controllers/cookieConsent.controller.js';

const router = express.Router();

router.get('/categories', getCookieCategories);
router.get('/status', getConsentStatus);
router.post('/save', saveOrUpdateConsent);
router.post('/withdraw', withdrawConsent);

export default router;
