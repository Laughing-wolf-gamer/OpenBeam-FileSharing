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
	getDropZoneUserFiles 
} from '../controllers/upload.controller.js';

import { upload } from '../lib/multer.utils.js';
import { verifyLoginToken } from '../middleware/authentication.Middleware.js';

const router = express.Router();

/* router.post('/upload-chunk', upload.single('chunk'), uploadChunk);
router.post('/folder-chunk', upload.single('chunk'), uploadFolderChunk); */
router.post('/upload-chunk', upload, uploadChunk);
router.post('/folder-chunk', upload, uploadFolderChunk);

router.post('/merge-zip-uniqueId', mergeFilesIntoZipUniqueId);

router.post('/merge', mergeChunks);
router.post('/folder-merge', mergeFolderChunks);
router.post('/cancel', cancelUpload);
router.get('/share-data/:id', getShareFile);
router.put('/share-file/:id', setShareFiles);
router.get('/decrypt/:id', tryDecryptFile);
router.patch('/lifecycle/:id', updateFileLifecycle)

router.get('/get-uploads-unique-id', getRecentUploadsByUniqueId)
router.get('/folders/get-folders-unique-id', getRecentFoldersByUniqueId)
router.delete('/delete-unique/:id', deleteFileByUniqueId);
router.delete('/delete-unique-bulk', deleteBulkByUniqueId)
router.delete('/folders/delete-unique/:folderId', deleteFolderByUniqueId)
router.delete('/folders/delete-bulk-unique', deleteFolderBullkUnique)


router.use(verifyLoginToken);

router.post('/merge-zip', mergeFilesIntoZip);
router.delete('/folders/delete-bulk', deleteFolderBullk)
router.delete('/folders/delete/:folderId', deleteFolderById)
router.get('/folders/all-folders', getAllFolders);
router.get('/get-uploads-user', getUsersShareFiles)
router.get('/get-recent-uploads', getRecentUploads)
router.delete('/delete/:id', deleteFile)
router.delete('/delete-bulk', deleteBulk)
router.get('/drop-zone-files', getDropZoneUserFiles);

export default router;