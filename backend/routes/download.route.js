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
} from "../controllers/download.controller.js";
import { accessRequestLimiter, downloadDataLimiter } from "../lib/other.utils.js";

const router = express.Router();

// Public endpoints
router.get('/custom/:slug', resolveCustomLink);
router.get('/custom-link/check', checkCustomLinkAvailability);

router.post('/request-access/:id', accessRequestLimiter, requestAccess);
router.post('/mark-complete/:id', markDownloadComplete);
router.get('/chunk-metadata/:id', getChunkMetadata);
router.get('/chunked/:fileId', downloadChunkedFile);
router.get('/download-chunk/:id/:chunkIndex', downloadChunkFiles);
router.get('/folders/zip-stream/:folderId', downloadFolderZipChunk);
router.post('/folders/download-all', downloadAllFolderFiles);
router.get('/folders/download-by-id/:folderId/:fileId', downloadFolderFileById);
router.get('/folders/folder/:folderId', getFolderTree);
router.get('/c/:slug',moveToCustomLinkDownload);
router.put('/download/loc/:id',downloadDataLimiter,updateDownloadLocation);
router.get('/download-data/:id', downloadDataLimiter, getDownloadUrl);
router.use(verifyLoginToken);

export default router;