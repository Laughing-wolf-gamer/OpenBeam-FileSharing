
import { 
	cloudinary,
	handleImageUpload,
	handleMultipleImageUpload,
	imageUploadOptions,
	videoUploadOptions 
} from "../lib/cloudinary.utils.js";
import logger from "../lib/winston.utils.js";

// Utility to determine if a file is an image
const isImage = (mimeType) => mimeType && mimeType.startsWith("image/");

// SINGLE FILE UPLOAD
export const uploadImageMiddleware = async (req, res, next) => {
	try {
		if (!req.file) {
			req.image = null;
			return next();
		}

		const b64 = req.file.buffer.toString("base64");
		const fileData = `data:${req.file.mimetype};base64,${b64}`;

		const uploadOptions = isImage(req.file.mimetype)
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
	} catch (error) {
		logger.error("Error while uploading single media: " + error.message);
		res.status(500).json({
			success: false,
			message: "Internal Server Error",
		});
	}
};

// PROCESS IMAGES PER COLOR (USED IN PRODUCT STRUCTURE)
export const processAllImages = async (req, res, next) => {
	try {
		const sizes = JSON.parse(req.body.sizes || "[]");
		const files = req.files;

		const uploadedImageUrls = await Promise.all(
			files.map((file) => {
				const uploadOpts = isImage(file.mimetype)
					? imageUploadOptions
					: videoUploadOptions;

				return new Promise((resolve, reject) => {
					const stream = cloudinary.uploader.upload_stream(uploadOpts, (err, result) => {
						if (err) return reject(err);
						resolve(result.secure_url);
					});
					stream.end(file.buffer);
				});
			})
		);

		let imageIndex = 0;
		for (const size of sizes) {
			for (const color of size.colors) {
				color.images = [];
				const imagesPerColor = color.imagesCount || 1;
				for (let i = 0; i < imagesPerColor; i++) {
					if (imageIndex < uploadedImageUrls.length) {
						color.images.push(uploadedImageUrls[imageIndex]);
						imageIndex++;
					}
				}
			}
		}

		req.sizesWithImages = sizes;
		next();
	} catch (error) {
		logger.error("Error in processAllImages: " + error.message);
		res.status(500).json({ success: false, message: "Error processing images" });
	}
};

// MULTIPLE IMAGE/VIDEO UPLOAD
export const processMultipleImage = async (req, res, next) => {
	try {
		if (!req.files || req.files.length === 0) {
			return res.status(400).json({ success: false, message: "No media files were provided!" });
		}

		const uploadResults = await Promise.all(
			req.files.map((file) => {
				const uploadOpts = isImage(file.mimetype)
					? imageUploadOptions
					: videoUploadOptions;

				const base64File = `data:${file.mimetype};base64,${file.buffer.toString("base64")}`;
				return cloudinary.uploader.upload(base64File, uploadOpts);
			})
		);

		if (!uploadResults || uploadResults.length === 0) {
			return res.status(400).json({ success: false, message: "No media files were uploaded!" });
		}

		const urls = uploadResults.map((res) => res.secure_url);
		req.sizesWithImages = uploadResults;
		next();
	} catch (error) {
		logger.error("Error while uploading multiple media files: " + error.message);
		res.status(500).json({
			success: false,
			message: "Internal Server Error",
		});
	}
};
