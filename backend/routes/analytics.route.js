import express from 'express';
import { recordEvent, summary, listEvents } from '../controllers/cookieAnalytics.controller.js';
import { eventLimiter } from '../lib/other.utils.js';

const router = express.Router();

router.post('/event', eventLimiter, recordEvent);
router.get('/summary', summary);
router.get('/events', listEvents);

export default router;
