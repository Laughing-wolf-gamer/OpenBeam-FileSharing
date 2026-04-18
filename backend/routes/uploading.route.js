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
import { downloadDataLimiter } from '../lib/other.utils.js';
import { upload } from '../middleware/uploader.middleware.js';

const router = express.Router();
router.post('/upload-chunk', upload, uploadChunk);
router.post('/folder-chunk', upload, uploadFolderChunk);
router.get('/status', getUploadStatus);

router.post('/merge-zip-uniqueId', mergeFilesIntoZipUniqueId);

router.post('/merge',checkTokenPresent, mergeChunks);
router.post('/folder-merge', mergeFolderChunks);
router.post('/cancel', cancelUpload);
router.get('/share-data/:id',downloadDataLimiter, getShareFile);
router.put('/share-file/:id',downloadDataLimiter, setShareFiles);
router.get('/decrypt/:id',downloadDataLimiter, tryDecryptFile);
router.patch('/lifecycle/:id',downloadDataLimiter, updateFileLifecycle)

router.get('/get-uploads-unique-id',downloadDataLimiter, getRecentUploadsByUniqueId)
router.get('/folders/get-folders-unique-id',downloadDataLimiter, getRecentFoldersByUniqueId)
router.delete('/delete-unique/:id',downloadDataLimiter, deleteFileByUniqueId);
router.delete('/delete-unique-bulk',downloadDataLimiter, deleteBulkByUniqueId)
router.delete('/folders/delete-unique/:folderId',downloadDataLimiter, deleteFolderByUniqueId)
router.delete('/folders/delete-bulk-unique',downloadDataLimiter, deleteFolderBullkUnique)

router.use(verifyLoginToken);

router.post('/merge-zip', mergeFilesIntoZip);
router.delete('/folders/delete-bulk',downloadDataLimiter, deleteFolderBullk)
router.delete('/folders/delete/:folderId',downloadDataLimiter, deleteFolderById)
router.get('/folders/all-folders',downloadDataLimiter, getAllFolders);
router.get('/get-uploads-user',downloadDataLimiter, getUsersShareFiles)
router.get('/get-recent-uploads',downloadDataLimiter, getRecentUploads)
router.delete('/delete/:id',downloadDataLimiter, deleteFile)
router.delete('/delete-bulk',downloadDataLimiter, deleteBulk)
router.get('/drop-zone-files',downloadDataLimiter, getDropZoneUserFiles);

export default router;