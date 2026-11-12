import express from 'express'
import { getDeletedFileHistory } from '../controllers/deletedFiles.controller.js';
import {
	cancelUpload,
	mergeChunks,
	mergeFilesIntoZip,
	mergeFolderChunks,
	tryDecryptFile,
	uploadChunk,
	uploadFolderChunk,
	mergeFilesIntoZipUniqueId,
	getUploadStatus,
	uploadReplaceChunk,
	mergeReplaceChunks
} from '../controllers/upload.controller.js';

import {
	checkTokenPresent,
	verifyLoginToken
} from '../middleware/authentication.Middleware.js';
import folderRoutes from './folders.route.js';
import { createLimiter } from '../lib/other.utils.js';
import { upload } from '../middleware/uploader.middleware.js';
import { requireEntitlement } from '../middleware/entitlement.middleware.js';
import { SUBSCRIPTION_FEATURES } from '../lib/subscriptionEntitlements.js';


import { deleteBulk, deleteBulkByUniqueId, deleteFile, deleteFileByUniqueId, getOwnFileSettings, replaceFileWithoutChangingLink, updateFileLifecycle } from '../controllers/users-controllers/update-files.controller.js';
import { getDropZoneFileBinary, getDropZoneUserFiles } from '../controllers/drop-zone/dropzone-controller.js';
import { getRecentUploads, getShareFile, getUsersShareFiles, setShareFiles } from '../controllers/users-controllers/auth-users-files-controller/files.controller.js';
import { getRecentUploadsByUniqueId } from '../controllers/users-controllers/non-auth-users-files-controller.js/files.controller.js';
import { deleteFolderById, getAllFolders } from '../controllers/users-controllers/folders-users-controllers/auth-users-folder.controller.js';
import { deleteFolderByUniqueId, getRecentFoldersByUniqueId } from '../controllers/users-controllers/folders-users-controllers/non-auth-users-folder.controller.js';

const router = express.Router();
router.get('/deleted-history', verifyLoginToken, getDeletedFileHistory);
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
	checkTokenPresent,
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
	'/get-uploads-unique-id',
	readLimiter,
	getRecentUploadsByUniqueId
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


router.post(
	'/decrypt/:id',
	decryptLimiter,
	tryDecryptFile
);
router.use('/folders',folderRoutes)
router.use(verifyLoginToken);
router.post('/replace-chunk',upload,uploadReplaceChunk);
router.post('/replace-merge',mergeLimiter,requireEntitlement(SUBSCRIPTION_FEATURES.FILE_REPLACE_KEEP_LINK),mergeReplaceChunks);
router.put('/replace-file/:id',lifecycleLimiter,requireEntitlement(SUBSCRIPTION_FEATURES.FILE_REPLACE_KEEP_LINK),upload,replaceFileWithoutChangingLink);
router.patch('/lifecycle/:id',lifecycleLimiter,updateFileLifecycle);
router.get('/file/:id',readLimiter,getOwnFileSettings);

router.post('/merge-zip',mergeFilesIntoZip);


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

router.get(
	'/drop-zone-binary/:id',
	readLimiter,
	getDropZoneFileBinary
);



export default router;
