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

const router = express.Router();


router.get('/',getFullSettings);
router.post('/subscribe-newsletter', subscribeUserToNewsletter);


// router.use(protectAdminRoute);

router.put('/update-static',protectAdminRoute,updateStaticSettings);
router.put('/update-email',protectAdminRoute,updateEmailTemplates);
router.put('/update-email-settings',protectAdminRoute,updateEmailSettings);
router.put('/update-branding',protectAdminRoute,updateBrandingSettings);
router.put('/update-seo',protectAdminRoute,updateSeoSettings);
router.put('/update-auth',protectAdminRoute,updateAuthSettings);
router.put('/update-maintenance',protectAdminRoute, updateMaintenanceMode);
export default router