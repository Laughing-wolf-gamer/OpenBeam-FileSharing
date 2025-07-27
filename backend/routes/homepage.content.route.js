import express from 'express';
import { getHomePageContent, updateHomePageContent } from '../controllers/homePage.controller.js';
import { protectAdminRoute } from '../middleware/authentication.Middleware.js';
import { cloudinary, imageUploadOptions, upload, videoUploadOptions } from '../lib/cloudinary.utils.js';
import logger from '../lib/winston.utils.js';

const router = express.Router();
const isImage = (mimeType) => mimeType && mimeType.startsWith("image/");

router.patch('/update-home-page',
	protectAdminRoute,
	upload.single('heroBackgroundImage'),
	async (req, res,next) => {
    const imageFile = req.file; // if uploaded
	if(!imageFile){
		req.image = null;
		return next();
	}
	const b64 = imageFile.buffer.toString("base64");
	const fileData = `data:${imageFile.mimetype};base64,${b64}`;

	const uploadOptions = isImage(imageFile.mimetype)
		? imageUploadOptions
		: videoUploadOptions;

	const result = await cloudinary.uploader.upload(fileData, uploadOptions);

	if (!result || result.error) {
		logger.error("Cloudinary upload error:", result?.error || "Unknown error");
		return res.status(500).json({
			success: false,
			message: result?.error || "Failed to upload media",
		});
	}

	req.image = result.secure_url;
	next();
    // process and save...
}, updateHomePageContent);
router.get('/', getHomePageContent);

export default router;