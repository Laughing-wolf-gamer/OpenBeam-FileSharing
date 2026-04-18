import multer from "multer";
import express from "express";
import { verifyLoginToken } from "../../middleware/authentication.Middleware.js";

import {
	createNewMedia,
	deleteBulkMedia,
	deleteSingleMedia,
	fetchAllMedia,
} from "../../controllers/admin-controllers/media.controller.js";
import {
	processMultipleImage,
	uploadChunkMiddleware,
} from "../../middleware/processImage.Middleware.js";
import { upload } from "../../lib/cloudinary.utils.js";


const router = express.Router();
router.use(verifyLoginToken);
router.get("/fetch-all", fetchAllMedia);

router.post(
	"/create",
	upload.array("files", 10),
	processMultipleImage,
	createNewMedia
);

router.post(
	"/upload-chunk",
	upload.single("file"),
	uploadChunkMiddleware,
	createNewMedia
);
router.delete("/delete/:id", deleteSingleMedia);
router.delete("/delete-bulk", deleteBulkMedia);

export default router;