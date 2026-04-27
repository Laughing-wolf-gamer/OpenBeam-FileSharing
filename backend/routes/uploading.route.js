import express from 'express'
import {
	cancelUpload,
	deleteFile,
	getAllFolders,
	getRecentUploads,
	getShareFile,
	getUsersShareFiles,
	mergeChunks,
	mergeFilesIntoZip,
	mergeFolderChunks,
	setShareFiles,
	tryDecryptFile,
	uploadChunk,
	uploadFolderChunk,
	updateFileLifecycle,
	deleteBulk,
	deleteFolderById,
	deleteFolderBullk,
	getRecentUploadsByUniqueId,
	getRecentFoldersByUniqueId,
	deleteFileByUniqueId,
	deleteFolderByUniqueId,
	deleteBulkByUniqueId,
	deleteFolderBullkUnique,
	mergeFilesIntoZipUniqueId,
	getDropZoneUserFiles,
	getUploadStatus
} from '../controllers/upload.controller.js';

import {
	checkTokenPresent,
	verifyLoginToken
} from '../middleware/authentication.Middleware.js';

import { createLimiter } from '../lib/other.utils.js';
import { upload } from '../middleware/uploader.middleware.js';

const router = express.Router();

//
// LIMITERS
//

const uploadChunkLimiter = createLimiter({
	windowMs: 60 * 1000,
	max: 300,
	message: 'Too many chunk uploads'
});

const folderChunkLimiter = createLimiter({
	windowMs: 60 * 1000,
	max: 300,
	message: 'Too many folder chunk uploads'
});

const statusLimiter = createLimiter({
	windowMs: 60 * 1000,
	max: 60,
	message: 'Too many status requests'
});

const mergeLimiter = createLimiter({
	windowMs: 60 * 1000,
	max: 20,
	message: 'Too many merge requests'
});

const cancelLimiter = createLimiter({
	windowMs: 60 * 1000,
	max: 30
});

const shareLimiter = createLimiter({
	windowMs: 60 * 1000,
	max: 40
});

const decryptLimiter = createLimiter({
	windowMs: 60 * 1000,
	max: 30
});

const lifecycleLimiter = createLimiter({
	windowMs: 60 * 1000,
	max: 30
});

const readLimiter = createLimiter({
	windowMs: 60 * 1000,
	max: 100
});

const deleteLimiter = createLimiter({
	windowMs: 60 * 1000,
	max: 50
});

//
// PUBLIC ROUTES
//

router.post(
	'/upload-chunk',
	upload,
	uploadChunk
);

router.post(
	'/folder-chunk',
	upload,
	uploadFolderChunk
);

router.get(
	'/status',
	statusLimiter,
	getUploadStatus
);

router.post(
	'/merge-zip-uniqueId',
	mergeLimiter,
	mergeFilesIntoZipUniqueId
);

router.post(
	'/merge',
	checkTokenPresent,
	mergeChunks
);

router.post(
	'/folder-merge',
	mergeLimiter,
	mergeFolderChunks
);

router.post(
	'/cancel',
	cancelLimiter,
	cancelUpload
);

router.get(
	'/share-data/:id',
	shareLimiter,
	getShareFile
);

router.put(
	'/share-file/:id',
	shareLimiter,
	setShareFiles
);

router.get(
	'/decrypt/:id',
	decryptLimiter,
	tryDecryptFile
);

router.patch(
	'/lifecycle/:id',
	lifecycleLimiter,
	updateFileLifecycle
);

router.get(
	'/get-uploads-unique-id',
	readLimiter,
	getRecentUploadsByUniqueId
);

router.get(
	'/folders/get-folders-unique-id',
	readLimiter,
	getRecentFoldersByUniqueId
);

router.delete(
	'/delete-unique/:id',
	deleteLimiter,
	deleteFileByUniqueId
);

router.delete(
	'/delete-unique-bulk',
	deleteLimiter,
	deleteBulkByUniqueId
);

router.delete(
	'/folders/delete-unique/:folderId',
	deleteLimiter,
	deleteFolderByUniqueId
);

router.delete(
	'/folders/delete-bulk-unique',
	deleteLimiter,
	deleteFolderBullkUnique
);

//
// AUTH REQUIRED
//

router.use(verifyLoginToken);

router.post(
	'/merge-zip',
	mergeFilesIntoZip
);

router.delete(
	'/folders/delete-bulk',
	deleteLimiter,
	deleteFolderBullk
);

router.delete(
	'/folders/delete/:folderId',
	deleteLimiter,
	deleteFolderById
);

router.get(
	'/folders/all-folders',
	readLimiter,
	getAllFolders
);

router.get(
	'/get-uploads-user',
	readLimiter,
	getUsersShareFiles
);

router.get(
	'/get-recent-uploads',
	readLimiter,
	getRecentUploads
);

router.delete(
	'/delete-bulk',
	deleteLimiter,
	deleteBulk
);

router.delete(
	'/delete/:id',
	deleteLimiter,
	deleteFile
);

router.get(
	'/drop-zone-files',
	readLimiter,
	getDropZoneUserFiles
);

export default router;