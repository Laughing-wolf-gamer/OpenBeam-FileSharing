import express from "express";
import { protectAdminRoute } from "../../middleware/authentication.Middleware.js";
import {
    getAdminRealtimeDashboardState,
    getAllRedisData,
    publishAdminRealtimeDashboardUpdate,
} from "../../controllers/admin-controllers/admin.realtime-dashboard.controller.js";

const router = express.Router();

router.use(protectAdminRoute);

router.get("/state", getAdminRealtimeDashboardState);
router.get("/redis", getAllRedisData);
router.post("/publish", publishAdminRealtimeDashboardUpdate);

export default router;
