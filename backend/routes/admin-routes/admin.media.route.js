import express from "express";
import { verifyLoginToken } from "../../middleware/authentication.Middleware.js";
import { createNewMedia, deleteBulkMedia, deleteSingleMedia, fetchAllMedia, generateBGImageLink } from "../../controllers/admin-controllers/media.controller.js";
import { upload } from "../../lib/cloudinary.utils.js";
import { processMultipleImage, uploadImageMiddleware } from "../../middleware/processImage.Middleware.js";

const router = express.Router();
router.use(verifyLoginToken);
router.get('/fetch-all', fetchAllMedia);
router.post('/create', upload.array('files', 10), processMultipleImage, createNewMedia)
router.delete('/delete/:id', deleteSingleMedia);
router.delete('/delete-bulk', deleteBulkMedia);
export default router;