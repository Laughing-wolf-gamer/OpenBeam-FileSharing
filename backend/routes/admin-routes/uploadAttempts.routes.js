import { Router } from 'express';
import { getUploadAttempts, getUploadAttemptById } from '../../controllers/admin-controllers/uploadAttempts.controller.js';

const router = Router();

router.get('/attempts', getUploadAttempts);
router.get('/attempts/:id', getUploadAttemptById);

export default router;