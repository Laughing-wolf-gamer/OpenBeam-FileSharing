import express from 'express';
import { protectAdminRoute, verifyLoginToken } from '../middleware/authentication.Middleware.js';
import { 
	getFullSettings,
	updateEmailTemplates,
	updateStaticSettings,
	updateEmailSettings,
	updateBrandingSettings,
	updateSeoSettings
} from '../controllers/settings.controller.js';

const router = express.Router();


router.get('/',getFullSettings);

router.use(protectAdminRoute);

router.put('/update-static',updateStaticSettings);
router.put('/update-email',updateEmailTemplates);
router.put('/update-email-settings',updateEmailSettings);
router.put('/update-branding',updateBrandingSettings);
router.put('/update-seo',updateSeoSettings);
export default router