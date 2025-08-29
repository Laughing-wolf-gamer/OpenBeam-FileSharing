import express from 'express'
import { cancelUpload, deleteFile, downloadChunkedFile, downloadChunkFiles, downloadFolderById, downloadFolderFileById, downloadMultipleFiles as downloadAllFolderFiles, getAllFolders, getDownloadUrl, getFolderTree, getRecentUploads, getShareFile, getUsersShareFiles, mergeChunks, mergeFilesIntoZip, mergeFolderChunks, setShareFiles, tryDecryptFile, uploadChunk, uploadFolderChunk, getChunkMetadata, markDownloadComplete, updateFileLifecycle, deleteBulk, deleteFolderById, deleteFolderBullk, getRecentUploadsByUniqueId, getRecentFoldersByUniqueId, deleteFileByUniqueId, deleteFolderByUniqueId, deleteBulkByUniqueId, deleteFolderBullkUnique } from '../controllers/upload.controller.js';
import { upload } from '../lib/multer.utils.js';
import { verifyLoginToken } from '../middleware/authentication.Middleware.js';

const router = express.Router();

router.post('/upload-chunk', upload.single('chunk'), uploadChunk);
router.post('/folder-chunk', upload.single('chunk'), uploadFolderChunk);
router.post('/merge', mergeChunks);
router.post('/folder-merge', mergeFolderChunks);
router.post('/cancel', cancelUpload);
router.get('/share-data/:id', getShareFile);
router.put('/share-file/:id', setShareFiles);
// Public upload/download routes
router.get('/decrypt/:id', tryDecryptFile);
// router.get('/chunk-metadata/:id', getChunkMetadata);
// Update lifecycle / smart expiry settings
router.patch('/lifecycle/:id', updateFileLifecycle)

// router.post('/mark-complete/:id', markDownloadComplete);
// router.get('/chunked/:fileId', downloadChunkedFile);
// router.get('/download-data/:id', getDownloadUrl);
// router.get('/download-chunk/:id/:chunkIndex', downloadChunkFiles);
// router.post('/folders/download-all', downloadAllFolderFiles)
// router.get('/folders/download-by-id/:folderId/:fileId', downloadFolderFileById);
// router.get('/folders/folder/:folderId', getFolderTree);

// Authenticated routes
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

export default router;