import express from 'express'
import { createLimiter } from '../lib/other.utils.js';
import { deleteFolderById, getAllFolders, getFolderTree } from '../controllers/users-controllers/folders-users-controllers/auth-users-folder.controller.js';
import { deleteFolderByUniqueId, getRecentFoldersByUniqueId } from '../controllers/users-controllers/folders-users-controllers/non-auth-users-folder.controller.js';
import { verifyLoginToken } from '../middleware/authentication.Middleware.js';

const router = express.Router();
const readLimiter = createLimiter({
	windowMs: 60 * 1000,
	max: 100
});

const deleteLimiter = createLimiter({
	windowMs: 60 * 1000,
	max: 50
});

router.get("/folder/:folderId", getFolderTree);
router.delete(
	'/delete-unique/:folderId',
	deleteLimiter,
	deleteFolderByUniqueId
);

router.get(
	'/get-folders-unique-id',
	readLimiter,
	getRecentFoldersByUniqueId
);

router.use(verifyLoginToken);

router.get(
	'/all-folders',
	readLimiter,
	getAllFolders
);
router.delete(
	'/delete/:folderId',
	deleteLimiter,
	deleteFolderById
);
export default router;