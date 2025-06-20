import express from 'express';
import { protectAdminRoute, verifyLoginToken } from '../middleware/authentication.Middleware.js';
import { 
	getFullSettings,
	updateEmailTemplates,
	updateStaticSettings
} from '../controllers/settings.controller.js';

const router = express.Router();


router.get('/',verifyLoginToken,getFullSettings);

router.use(protectAdminRoute);

router.put('/update-static',updateStaticSettings);
router.put('/update-email',updateEmailTemplates);
export default router