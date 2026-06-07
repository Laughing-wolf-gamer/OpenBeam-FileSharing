import express from 'express';
import { protectAdminRoute, verifyLoginToken } from '../middleware/authentication.Middleware.js';
import { 
	getFullSettings,
	updateEmailTemplates,
	updateStaticSettings,
	updateEmailSettings,
	updateBrandingSettings,
	updateSeoSettings,
	updateAuthSettings,
	subscribeUserToNewsletter,
	updateMaintenanceMode
} from '../controllers/settings.controller.js';
import { createLimiter } from '../lib/other.utils.js';

const router = express.Router();

const settingsLimmiter = createLimiter({
	windowMs: 60 * 1000,
	max: 100
});
const subscribeLimiter = createLimiter({
	windowMs: 60 * 1000,
	max: 50,
	message: 'Too many subscription requests'
});

router.get('/', settingsLimmiter, getFullSettings);
router.post('/subscribe-newsletter', subscribeLimiter, subscribeUserToNewsletter);


router.use(protectAdminRoute);

router.put('/update-static',protectAdminRoute,updateStaticSettings);
router.put('/update-email',protectAdminRoute,updateEmailTemplates);
router.put('/update-email-settings',protectAdminRoute,updateEmailSettings);
router.put('/update-branding',protectAdminRoute,updateBrandingSettings);
router.put('/update-seo',protectAdminRoute,updateSeoSettings);
router.put('/update-auth',protectAdminRoute,updateAuthSettings);
router.put('/update-maintenance',protectAdminRoute, updateMaintenanceMode);
export default router