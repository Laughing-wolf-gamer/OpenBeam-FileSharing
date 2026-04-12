import express from 'express';
import { verifyLoginToken } from '../middleware/authentication.Middleware.js';
import {
	createUpdate,
	getUpdates,
	getUpdateById,
	updateUpdate,
	deleteUpdate,
	getLatestPublishedUpdate,
} from '../controllers/updates.controller.js';

const router = express.Router();

// Public endpoint to fetch latest published update (for banners, etc.)
router.get('/latest', getLatestPublishedUpdate);

// Public listing of published updates
router.get('/', getUpdates);

// Protected CRUD endpoints (admin / dashboard only)
router.use(verifyLoginToken);
router.post('/', createUpdate);
router.get('/:id', getUpdateById);
router.patch('/:id', updateUpdate);
router.delete('/:id', deleteUpdate);

export default router;
