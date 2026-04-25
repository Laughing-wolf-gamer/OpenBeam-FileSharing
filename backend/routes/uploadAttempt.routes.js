import { Router } from 'express';
import {
	startAttempt,
	updateProgress,
	completeAttempt,
	failAttempt,
} from '../controllers/uploadAttempt.controller.js';

const router = Router();

router.post('/', startAttempt);
router.patch('/:id/progress', updateProgress);
router.patch('/:id/success', completeAttempt);
router.patch('/:id/fail', failAttempt);
export default router;