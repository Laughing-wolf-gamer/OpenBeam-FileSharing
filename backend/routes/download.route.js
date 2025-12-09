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
  getFolderForUniqueId,
} from "../controllers/download.controller.js";
import { accessRequestLimiter } from "../lib/other.utils.js";

const router = express.Router();

router.post('/request-access/:id', accessRequestLimiter, requestAccess);
router.post('/mark-complete/:id', markDownloadComplete);
router.get('/chunk-metadata/:id', getChunkMetadata);
router.get('/chunked/:fileId', downloadChunkedFile);
router.get('/download-data/:id', getDownloadUrl);
router.get('/download-chunk/:id/:chunkIndex', downloadChunkFiles);
router.post('/folders/download-all', downloadAllFolderFiles);
router.get('/folders/download-by-id/:folderId/:fileId', downloadFolderFileById);
router.get('/folders/get-by-uniqueqId/:folderId', getFolderForUniqueId);

router.use(verifyLoginToken);
router.get('/folders/folder/:folderId', getFolderTree);

export default router;