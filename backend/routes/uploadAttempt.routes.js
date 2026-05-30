import { Router } from 'express';
import {
	getUploadLimits,
	startAttempt,
	updateProgress,
	completeAttempt,
	failAttempt,
} from '../controllers/uploadAttempt.controller.js';
import { checkTokenPresent } from '../middleware/authentication.Middleware.js';

const router = Router();

// Optional auth: sets req.user when a valid Bearer token is present
router.use(checkTokenPresent);

router.get('/limits', getUploadLimits);
router.post('/', startAttempt);
router.patch('/:id/progress', updateProgress);
router.patch('/:id/success', completeAttempt);
router.patch('/:id/fail', failAttempt);
export default router;