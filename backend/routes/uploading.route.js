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

import { checkTokenPresent, verifyLoginToken } from '../middleware/authentication.Middleware.js';
import { createLimiter, downloadDataLimiter } from '../lib/other.utils.js';
import { upload } from '../middleware/uploader.middleware.js';
const limiter = createLimiter({
	windowMs: 60_000, // 1 min
	max: 20,
	message: 'We are processing too many requests. Please try after some time.',
});
const router = express.Router();
router.post('/upload-chunk', upload, uploadChunk);
router.post('/folder-chunk', upload, uploadFolderChunk);
router.get('/status', limiter, getUploadStatus);

router.post('/merge-zip-uniqueId', limiter, mergeFilesIntoZipUniqueId);

router.post('/merge',checkTokenPresent, mergeChunks);
router.post('/folder-merge', mergeFolderChunks);
router.post('/cancel',limiter, cancelUpload);
router.get('/share-data/:id',limiter, getShareFile);
router.put('/share-file/:id',limiter, setShareFiles);
router.get('/decrypt/:id',limiter, tryDecryptFile);
router.patch('/lifecycle/:id',limiter, updateFileLifecycle)

router.get('/get-uploads-unique-id',limiter, getRecentUploadsByUniqueId)
router.get('/folders/get-folders-unique-id',limiter, getRecentFoldersByUniqueId)
router.delete('/delete-unique/:id',limiter, deleteFileByUniqueId);
router.delete('/delete-unique-bulk',limiter, deleteBulkByUniqueId)
router.delete('/folders/delete-unique/:folderId',limiter, deleteFolderByUniqueId)
router.delete('/folders/delete-bulk-unique',limiter, deleteFolderBullkUnique)

router.use(verifyLoginToken);

router.post('/merge-zip', mergeFilesIntoZip);
router.delete('/folders/delete-bulk',limiter, deleteFolderBullk)
router.delete('/folders/delete/:folderId',limiter, deleteFolderById)
router.get('/folders/all-folders',limiter, getAllFolders);
router.get('/get-uploads-user',limiter, getUsersShareFiles)
router.get('/get-recent-uploads', limiter, getRecentUploads)
router.delete('/delete-bulk',limiter, deleteBulk)
router.delete('/delete/:id',limiter, deleteFile)
router.get('/drop-zone-files', limiter, getDropZoneUserFiles);

export default router;