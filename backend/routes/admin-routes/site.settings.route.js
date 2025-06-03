import express from 'express';
import { protectAdminRoute } from '../../middleware/authentication.Middleware.js';
import { 
	updateExpirationDate,
	updateExpirationTimePresets, 
	updateFileShareNotifiTemplate,
	updateMaximumFileSize,
	updatePasswordDeliveryNotifiTemplate,
	updateNotifyOnDownload 
} from '../../controllers/admin-controllers/settings.controller.js';

const router = express.Router();

router.use(protectAdminRoute);

router.put('/update-max-file',updateMaximumFileSize);
router.put('/update-expire-time',updateExpirationDate);
router.put('/update-expire-preset',updateExpirationTimePresets);
router.put('/email/file-share-notifi',updateFileShareNotifiTemplate);
router.put('/email/pass-dilivery-notifi',updatePasswordDeliveryNotifiTemplate);

router.put('/toggle/download-notify',updateNotifyOnDownload);
router.put('/toggle/password-protection',updateNotifyOnDownload);

export default router