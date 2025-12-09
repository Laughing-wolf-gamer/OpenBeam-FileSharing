import express from "express";
import { protectAdminRoute } from "../../middleware/authentication.Middleware.js";
import { getAllUser, getAverageUserIncrease, getAverageExpireTime, getUploadingChart, getAverageTotalFilesChange, getUserById, trySendingEmail, removeUserById, banUserById, getNewUsersPerDay, getTotalUploadsPerDay, getUserGrowthRate, getMostActiveFileSharers, getVisitorEngament, getFolderUploadFrequency } from "../../controllers/admin-controllers/dashboard.controller.js";
import { listLogs, getLogFile } from '../../controllers/admin-controllers/logs.controller.js';

const router = express.Router();

router.use(protectAdminRoute);



router.get('/dashboard-user',getAllUser);
router.get('/average-user',getAverageUserIncrease);
router.get('/average-file',getAverageTotalFilesChange);
router.get('/dashboard-average-expireTime',getAverageExpireTime)
router.get('/dashboard-chart',getUploadingChart)
router.get('/fetch-user-id/:id',getUserById);
router.post('/send-email',trySendingEmail);

router.get('/folders-freq',getFolderUploadFrequency);
router.get('/new-user',getNewUsersPerDay);
router.get('/total-uploads-perDay',getTotalUploadsPerDay);
router.get('/user-growth-rate',getUserGrowthRate);
router.get('/most-active-file-sharers', getMostActiveFileSharers);
router.get('/visitor-engagement',getVisitorEngament);
router.delete('/user/:id',removeUserById);
router.patch('/user-ban/:id',banUserById);
// List all log files
router.get('/logs', listLogs);

// Download a specific log file
router.get('/logs/:name', getLogFile);
router.get('/error-logs', (req, res) => {
  res.sendFile('error-logs.txt', { root: './logs' });
});
export default router