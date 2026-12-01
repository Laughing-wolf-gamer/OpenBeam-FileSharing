import { Router } from 'express';
import { getUploadAttempts, getUploadAttemptReport, getUploadAttemptById, deleteAttemsptsBulk } from '../../controllers/admin-controllers/uploadAttempts.controller.js';

const router = Router();

router.get('/attempts', getUploadAttempts);
router.get('/attempts/report', getUploadAttemptReport);
router.get('/attempts/:id', getUploadAttemptById);
router.delete('/attempts/bulk', deleteAttemsptsBulk);

export default router;