import { Router } from 'express';
import { getUploadAttempts, getUploadAttemptReport, getUploadAttemptById, deleteAttemsptsBulk, getGuestUploaderEmails } from '../../controllers/admin-controllers/uploadAttempts.controller.js';
import { protectAdminRoute } from '../../middleware/authentication.Middleware.js';

const router = Router();

router.use(protectAdminRoute);
router.get('/guest-emails', getGuestUploaderEmails);
router.get('/attempts', getUploadAttempts);
router.get('/attempts/report', getUploadAttemptReport);
router.get('/attempts/:id', getUploadAttemptById);
router.delete('/attempts/bulk', deleteAttemsptsBulk);

export default router;
