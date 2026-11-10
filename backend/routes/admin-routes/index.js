import express from "express";
import adminActivityRoute from './admin.activity.route.js';
import adminBlogRoute from "./admin.blog.route.js";
import adminPaymentFeaturesRoute from "./admin.payment-features.route.js";
import adminPricingRoute from "./admin.pricing.route.js";
import adminEmailRoute from "./admin.email.route.js";
import adminAuthRoute from "./auth.route.js";
import adminDashboardRoute from "./dashboard.route.js";
import adminLogsRoute from "./admin.logs.route.js";
import adminFilesRoute from "./files.route.js";
import adminLiveShareRoute from "./liveShare.route.js";
import adminMediaRoutes from "./admin.media.route.js";
import adminUploadAttemptRoutes from "./admin.uploadAttempts.routes.js";
import newsletterRoutes from "./newsletter.routes.js";
import contactManagementRoute from "./admin.contact-mangment.route.js";
import adminAnalyticsRoute from "./admin-analytics.route.js";
import { protectAdminRoute } from "../../middleware/authentication.Middleware.js";
import adminFilesBackupRoute from "./admin.files_backup.route.js";
import adminRealtimeDashboardRoute from "./admin.realtime-dashboard.route.js";
const router = express.Router();
router.use('/activity', adminActivityRoute);

router.use('/contact-management',contactManagementRoute);
router.use("/blogs", adminBlogRoute)
router.use("/payment-features", adminPaymentFeaturesRoute)
router.use("/pricing", adminPricingRoute)
router.use("/email", adminEmailRoute)
router.use("/auth", adminAuthRoute)
router.use("/dashboard", adminDashboardRoute)
router.use("/logs", adminLogsRoute)
router.use("/files", adminFilesRoute)
router.use("/live-share", adminLiveShareRoute)
router.use("/media", adminMediaRoutes)
router.use("/uploads-attempts", adminUploadAttemptRoutes)
router.use("/newsletter", newsletterRoutes)
router.use('/analytics', adminAnalyticsRoute)
router.use('/files-backup', adminFilesBackupRoute)
router.use('/realtime-dashboard', adminRealtimeDashboardRoute)

export default router;
