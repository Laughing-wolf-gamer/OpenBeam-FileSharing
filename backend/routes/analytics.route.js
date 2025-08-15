import express from 'express';
import { recordEvent, summary, listEvents } from '../controllers/cookieAnalytics.controller.js';

const router = express.Router();

router.post('/event', recordEvent);
router.get('/summary', summary);
router.get('/events', listEvents);

export default router;
