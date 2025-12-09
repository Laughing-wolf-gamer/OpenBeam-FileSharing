import express from 'express';
import { trackEngagement } from '../controllers/engagement.controller.js';
import { eventLimiter } from '../lib/other.utils.js';

const router = express.Router();

router.post('/track', eventLimiter, trackEngagement);

export default router;