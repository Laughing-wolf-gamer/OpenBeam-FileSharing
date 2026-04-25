import express from 'express';
import { protectAdminRoute } from '../../middleware/authentication.Middleware.js';
import { deleteBulkLiveShares, getAllLiveShares } from '../../controllers/admin-controllers/liveShare.controller.js';

const router = express.Router();

router.use(protectAdminRoute);

router.get('/fetch-all', getAllLiveShares);
router.delete('/bulk', deleteBulkLiveShares);

export default router;
