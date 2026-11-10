import express from "express";
import { parseUserFromToken } from '../middleware/authentication.Middleware.js';
import { trackDownloadAttempt } from '../lib/adminActivity.js';
import { verifyLoginToken } from "../middleware/authentication.Middleware.js";
import {
	downloadChunkedFile,
	downloadChunkFiles,
	getChunkMetadata,
	getDownloadUrl,
	markDownloadComplete,
	requestAccess,
	downloadMultipleFiles as downloadAllFolderFiles,
	downloadFolderFileById,
	resolveCustomLink,
	checkCustomLinkAvailability,
	moveToCustomLinkDownload,
	downloadFolderZipChunk,
	updateDownloadLocation,
	tryDecryptFolderFile,
	markFolderComplete,
} from "../controllers/download.controller.js";
import { accessRequestLimiter, createLimiter, downloadDataLimiter } from "../lib/other.utils.js";

const router = express.Router();
const requestAccessLimiter = createLimiter({
	windowMs: 60_000, // 1 min
	max: 5,
	message: 'You have made too many access requests. Please try again later.',
});
const locationUpdateLimiter = createLimiter({
	windowMs: 60_000, // 1 min
	max: 20,
	message: 'We are processing too many requests. Please try after some time.',
});
const downloadDataRequestLimiter = createLimiter({
	windowMs: 60_000, // 1 min
	max: 20,
	message: 'We are processing too many requests. Please try after some time.',
});
router.get('/custom/:slug', resolveCustomLink);
router.get('/custom-link/check', checkCustomLinkAvailability);

router.post('/request-access/:id', requestAccessLimiter, requestAccess);
router.post('/folder/mark-complete/:id',markFolderComplete)
router.post('/mark-complete/:id', markDownloadComplete);
router.get('/chunk-metadata/:id', parseUserFromToken, trackDownloadAttempt, getChunkMetadata);
router.get('/chunked/:fileId', parseUserFromToken, trackDownloadAttempt, downloadChunkedFile);


router.post('/folder/decrypt/:id', tryDecryptFolderFile);


router.get('/download-chunk/:id/:chunkIndex', downloadChunkFiles);
router.get('/folders/zip-stream/:folderId', parseUserFromToken, trackDownloadAttempt, downloadFolderZipChunk);
router.post('/folders/download-all', parseUserFromToken, trackDownloadAttempt, downloadAllFolderFiles);
router.get('/folders/download-by-id/:folderId/:fileId', parseUserFromToken, trackDownloadAttempt, downloadFolderFileById);
router.get('/c/:slug',moveToCustomLinkDownload);
router.put('/download/loc/:id',locationUpdateLimiter, updateDownloadLocation);
router.get('/download-data/:id', downloadDataRequestLimiter, getDownloadUrl);

export default router;
