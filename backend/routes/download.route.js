import express from "express";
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
  getFolderTree,
//   getFolderForUniqueId,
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
router.get('/chunk-metadata/:id', getChunkMetadata);
router.get('/chunked/:fileId', downloadChunkedFile);
router.post('/folder/decrypt/:id', tryDecryptFolderFile);
router.get('/download-chunk/:id/:chunkIndex', downloadChunkFiles);
router.get('/folders/zip-stream/:folderId', downloadFolderZipChunk);
router.post('/folders/download-all', downloadAllFolderFiles);
router.get('/folders/download-by-id/:folderId/:fileId', downloadFolderFileById);
router.get('/folders/folder/:folderId', getFolderTree);
router.get('/c/:slug',moveToCustomLinkDownload);
router.put('/download/loc/:id',locationUpdateLimiter, updateDownloadLocation);
router.get('/download-data/:id', downloadDataRequestLimiter, getDownloadUrl);
router.use(verifyLoginToken);

export default router;