import fs from "fs";
import path from "path";
import {
	cloudinary,
	imageUploadOptions,
	uploadToCloudinary,
	videoUploadOptions
} from "../lib/cloudinary.utils.js";
import { Readable } from "stream";
import logger from "../lib/winston.utils.js";


const chunksDir = path.resolve("cloud/temp/chunks");
if (!fs.existsSync(chunksDir)) fs.mkdirSync(chunksDir, { recursive: true });

const isImage = (mimeType) => mimeType && mimeType.startsWith("image/");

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

export const processMultipleImage = async (req, res, next) => {
	try {
		if (!req.files || req.files.length === 0) {
			req.sizesWithImages = [];
			return next();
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

export const streamUploadMiddleware = async (req, res) => {
	try {
		const { filename, mimetype } = req.headers;

		const isImg = isImage(mimetype);

		const uploadStream = cloudinary.uploader.upload_stream(
			{
				...(isImg ? imageUploadOptions : videoUploadOptions),
				resource_type: isImg ? "image" : "auto",
				public_id: filename
			},
			(err, result) => {
				if (err) {
					logger.error("Stream upload error:", err);
					return res.status(500).json({ message: "Upload failed" });
				}

				return res.json({
					success: true,
					url: result.secure_url
				});
			}
		);

		req.pipe(uploadStream);
	} catch (error) {
		logger.error("Streaming error:", error);
		res.status(500).json({ message: "Streaming failed" });
	}
};
const uploadBufferStream = (buffer, options) => {
	return new Promise((resolve, reject) => {
		const stream = cloudinary.uploader.upload_stream(
			options,
			(err, result) => {
				if (err) return reject(err);
				resolve(result);
			}
		);

		const readable = new Readable();
		readable.push(buffer);
		readable.push(null);
		readable.pipe(stream);
	});
};


export const uploadChunkMiddleware = async (req, res, next) => {
	try {
		const { chunkIndex, totalChunks, filename, type,metadata } = req.body;
		const hasChunkMeta =
		chunkIndex !== undefined &&
		totalChunks !== undefined &&
		filename;

		if (!req.file) {
			return res.status(400).json({ error: "No file uploaded" });
		}

		if (hasChunkMeta) {
			const numericIndex = parseInt(chunkIndex, 10);
			const numericTotal = parseInt(totalChunks, 10);

			logger.info(
				`Received chunk ${numericIndex + 1}/${numericTotal} for file ${filename} (type: ${type})`
			);

			const tempFilePath = path.join(chunksDir, `${filename}.part`);
			const chunkData = fs.readFileSync(req.file.path);
			fs.appendFileSync(tempFilePath, chunkData);
			await fs.promises.unlink(req.file.path).catch(() => {});
			if (numericIndex === numericTotal - 1) {
				let fileToUpload = tempFilePath;
				const publicId = `open-beam/${Date.now()}-${path.basename(fileToUpload)}`;
				const result = await uploadToCloudinary(fileToUpload, {
					folder: "open-beam/media",
					publicId,
					resourceType: type === "video" ? "video" : "image",
				});

				await fs.promises.unlink(tempFilePath).catch(() => {});
				req.uploadedFile = result;
				let parsedMetadata = {};

				try {

					if (typeof metadata === "string") {

						parsedMetadata =
							JSON.parse(metadata);

					}
					else if (
						typeof metadata === "object" &&
						metadata !== null
					) {

						parsedMetadata =
							metadata;

					}

				}
				catch (err) {

					logger.error(
						"Metadata parse error:",
						err
					);

					parsedMetadata = {};
				}

				req.metadata = {
					...parsedMetadata,

					resource_type:
						type === "video"
							? "video"
							: type === "image"
							? "image"
							: "raw"
				};
				return next();
			}

			return res.json({ message: `Chunk ${chunkIndex} received` });
		}

		const filePath = req.file.path;
		const publicId = `open-beam/${Date.now()}-${req.file.originalname}`;
		const result = await uploadToCloudinary(filePath, {
			folder: "open-beam/media",
			publicId,
			resourceType: type === "video" ? "video" : "image",
		});

		req.uploadedFile = result;
		console.log("Uploaded file result:", typeof metadata);
		let parsedMetadata = {};

		try {

			if (typeof metadata === "string") {

				parsedMetadata =
					JSON.parse(metadata);

			}
			else if (
				typeof metadata === "object" &&
				metadata !== null
			) {

				parsedMetadata =
					metadata;

			}

		}
		catch (err) {

			logger.error(
				"Metadata parse error:",
				err
			);

			parsedMetadata = {};
		}

		req.metadata = {
			...parsedMetadata,

			resource_type:
				type === "video"
					? "video"
					: type === "image"
					? "image"
					: "raw"
		};
		next();
	} catch (error) {
		logger.error("Chunk upload error:", error);
		res.status(500).json({ message: "Chunk upload failed" });
	}
};