
import express from "express";
import { 
	downloadChunkedFile,
	downloadChunkFiles,
	downloadMultipleFiles as downloadAllFolderFiles, 
	downloadFolderFileById, 
	getDownloadUrl, 
	getFolderTree, 
	markDownloadComplete, 
	getChunkMetadata,
	requestAccess
} from "../controllers/upload.controller.js";
import { verifyLoginToken } from "../middleware/authentication.Middleware.js";

const router = express.Router();

router.post('/request-access/:id', requestAccess);
router.post('/mark-complete/:id', markDownloadComplete);
router.get('/chunk-metadata/:id', getChunkMetadata);
router.get('/chunked/:fileId', downloadChunkedFile);
router.get('/download-data/:id', getDownloadUrl);
router.get('/download-chunk/:id/:chunkIndex', downloadChunkFiles);
router.post('/folders/download-all', downloadAllFolderFiles)
router.get('/folders/download-by-id/:folderId/:fileId', downloadFolderFileById);
router.use(verifyLoginToken);
router.get('/folders/folder/:folderId', getFolderTree);

export default router;