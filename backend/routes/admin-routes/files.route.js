import express from "express";
import { protectAdminRoute } from "../../middleware/authentication.Middleware.js";
import { getAllFiles, getAllFoldersByTree, getFileById, removeFileById, removeFolderById } from "../../controllers/admin-controllers/files.controller.js";

const router = express.Router();


router.use(protectAdminRoute);

router.get('/fetch-all',getAllFiles)
router.get('/fetch-file/:id',getFileById);
router.get('/fetch-all-folders',getAllFoldersByTree)
router.delete('/remove-file/:id',removeFileById)
router.delete('/folders/remove-folder/:folderId',removeFolderById)


export default router;