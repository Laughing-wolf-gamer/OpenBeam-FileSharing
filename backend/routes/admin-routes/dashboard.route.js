import express from "express";
import { protectAdminRoute } from "../../middleware/authentication.Middleware.js";
import { getAllUser, getAverageUserIncrease, getAverageExpireTime, getUploadingChart, getAverageTotalFilesChange } from "../../controllers/admin-controllers/dashboard.controller.js";

const router = express.Router();

router.use(protectAdminRoute)
router.get('/dashboard-user',getAllUser)
router.get('/average-user',getAverageUserIncrease);
router.get('/average-file',getAverageTotalFilesChange);
router.get('/dashboard-average-expireTime',getAverageExpireTime)
router.get('/dashboard-chart',getUploadingChart)
// router.get('/get-active-user',getActiveUser)
// router.get('/get-average-expireTime',getAverageExpireTime)

export default router