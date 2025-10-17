import { Router } from 'express';
import {
	startAttempt,
	updateProgress,
	completeAttempt,
	failAttempt,
	listAttempts,
	getAttempt,
} from '../controllers/uploadAttempt.controller.js';

const router = Router();

// create and manage attempts
router.post('/', startAttempt);
router.patch('/:id/progress', updateProgress);
router.patch('/:id/success', completeAttempt);
router.patch('/:id/fail', failAttempt);

// fetch attempts
router.get('/', listAttempts);
router.get('/:id', getAttempt);

export default router;