import { Router } from 'express';
import { getUploadAttempts, getUploadAttemptById } from '../../controllers/admin-controllers/uploadAttempts.controller.js';

const router = Router();

// GET /admin/uploads/attempts
router.get('/attempts', getUploadAttempts);

// GET /admin/uploads/attempts/:id
router.get('/attempts/:id', getUploadAttemptById);

export default router;