import express from 'express';
import { recordEvent, summary, listEvents } from '../controllers/cookieAnalytics.controller.js';
import { eventLimiter } from '../lib/other.utils.js';
import { safe } from '../lib/utils/keepAlive.utils.js';

const router = express.Router();

router.post('/event', eventLimiter, safe(recordEvent));
router.get('/summary', safe(summary));
router.get('/events', safe(listEvents));

export default router;
