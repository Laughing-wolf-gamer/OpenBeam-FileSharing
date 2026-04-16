import { v2 as cloudinary } from 'cloudinary';
import multer from 'multer';
import pLimit from 'p-limit';
import logger from './winston.utils.js';
import fs from "fs";
import path from "path";
cloudinary.config({
	cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
	api_key: process.env.CLOUDINARY_API_KEY,
	api_secret: process.env.CLOUDINARY_API_SECRET,
});

const timeout = 120000;
const concurrencyLimit = 10;

const imageUploadOptions = {
	resource_type: 'image',
	gravity: 'auto',
	timeout,
	fetch_format: 'auto',
	format: 'webp',
	quality: 'auto'
};


const videoUploadOptions = {
	resource_type: 'auto',
	timeout
};

function isImage(mimeType) {
	return mimeType && mimeType.startsWith('image/');
}

async function handleImageUpload(fileBuffer, originalname, mimetype) {
	try {
		const uploadType = isImage(mimetype) ? imageUploadOptions : videoUploadOptions;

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


export const uploadToCloudinary = async (
	filePath,
	{
		folder = "openbeam/media",
		publicId,
		resourceType = "image",
		largeVideoThresholdBytes = 10 * 1024 * 1024,
	} = {}
) => {
	if (!filePath) throw new Error("filePath is required for uploadToCloudinary");

	try {
		const stats = await fs.promises.stat(filePath);
		const isLargeVideo = resourceType === "video" && stats.size > largeVideoThresholdBytes;

		if (isLargeVideo) {
			return await new Promise((resolve, reject) => {
				const stream = cloudinary.uploader.upload_stream(
					{
						folder,
						public_id: publicId,
						resource_type: "video",
						chunk_size: 6 * 1024 * 1024,
						overwrite: true,
					},
					(error, result) => {
						fs.promises.unlink(filePath).catch(() => {});
						if (error) return reject(error);
						resolve({
							url: result.secure_url,
							publicId: result.public_id,
							duration: result.duration,
						});
					}
				);

				fs.createReadStream(filePath).pipe(stream);
			});
		}

		const result = await cloudinary.uploader.upload(filePath, {
			folder,
			public_id: publicId,
			overwrite: true,
			resource_type: resourceType,
		});

		await fs.promises.unlink(filePath).catch(() => {});

		return {
			url: result.secure_url,
			publicId: result.public_id,
			duration: result.duration,
		};
	} finally {
		if (filePath) {
			await fs.promises.unlink(filePath).catch(() => {});
		}
	}
};
const upload = multer({ dest: "cloud/temp" });
export {
	handleImageUpload,
	handleMultipleImageUpload,
	upload,
	imageUploadOptions,
	videoUploadOptions,
	cloudinary
};
