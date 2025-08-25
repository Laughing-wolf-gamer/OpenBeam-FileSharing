import express from 'express';
import { trackEngagement } from '../controllers/engagement.controller.js';
const router = express.Router();

router.post('/track', trackEngagement);

export default router;