import express from 'express';
import { recordEvent, summary, listEvents } from '../controllers/cookieAnalytics.controller.js';
import { eventLimiter } from '../lib/other.utils.js';
import { safe } from '../lib/utils/keepAlive.utils.js';

import { recordAttribution } from '../lib/visitorAttribution.js';
import { checkTokenPresent } from '../middleware/authentication.Middleware.js';

const router = express.Router();

router.post('/attribution', eventLimiter, checkTokenPresent, safe(recordAttribution));
router.post('/event', eventLimiter, safe(recordEvent));
export default router;
