import express from "express";
import { protectAdminRoute } from "../../middleware/authentication.Middleware.js";
import { safe } from "../../lib/utils/keepAlive.utils.js";
import { listEvents, summary } from "../../controllers/cookieAnalytics.controller.js";

const router = express.Router();

router.use(protectAdminRoute)
router.get('/summary', safe(summary));
router.get('/events', safe(listEvents));
export default router;
