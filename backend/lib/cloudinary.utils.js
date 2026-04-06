import { v2 as cloudinary } from 'cloudinary';
import multer from 'multer';
import pLimit from 'p-limit';
import logger from './winston.utils.js';

cloudinary.config({
	cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
	api_key: process.env.CLOUDINARY_API_KEY,
	api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Common timeout and concurrency limit
const timeout = 120000;
const concurrencyLimit = 10;

// Transformations for images only (convert to WebP)
const imageUploadOptions = {
	resource_type: 'image',
	gravity: 'auto',
	timeout,
	fetch_format: 'auto',
	format: 'webp',
	quality: 'auto'
};


// Transformations for other media (videos, gifs)
const videoUploadOptions = {
	resource_type: 'auto', // auto-detect
	timeout
};

// Utility: determine if the file is an image
function isImage(mimeType) {
	return mimeType && mimeType.startsWith('image/');
}

async function handleImageUpload(fileBuffer, originalname, mimetype) {
	try {
		const uploadType = isImage(mimetype) ? imageUploadOptions : videoUploadOptions;

		// Cloudinary uploader accepts buffer as base64 string
		const fileDataUri = `data:${mimetype};base64,${fileBuffer.toString('base64')}`;

		const result = await cloudinary.uploader.upload(fileDataUri, uploadType);
		return result;
	} catch (error) {
		logger.error('Error uploading to Cloudinary:', error);
		throw new Error('Cloudinary upload failed');
	}
}

async function handleMultipleImageUpload(files) {
	try {
		const limit = pLimit(concurrencyLimit);

		const uploadPromises = files.map((file) =>
			limit(() => {
				const isImg = isImage(file.mimetype);
				const uploadOpts = isImg ? imageUploadOptions : videoUploadOptions;

				const fileDataUri = `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
				return cloudinary.uploader.upload(fileDataUri, uploadOpts);
			})
		);

		const results = await Promise.all(uploadPromises);
		return results;
	} catch (error) {
		logger.error('Error uploading multiple files to Cloudinary:', error);
		return { error: error.message };
	}
}

// Multer setup
const storage = multer.memoryStorage();

const upload = multer({
	storage,
	// limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE || '52428800') } // default 50MB
});
export {
	handleImageUpload,
	handleMultipleImageUpload,
	upload,
	imageUploadOptions,
	videoUploadOptions,
	cloudinary
};
