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

const isImage = (mimeType) =>
	mimeType && mimeType.startsWith("image/");
export const uploadImageMiddleware = async (req, res, next) => {
	try {
		if (!req.file) {
			req.image = null;
			return next();
		}

		const isImg = isImage(req.file.mimetype);

		const result = await uploadBufferStream(req.file.buffer, {
			...(isImg ? imageUploadOptions : videoUploadOptions),
			resource_type: isImg ? "image" : "auto"
		});

		req.image = result.secure_url;
		next();
	} catch (error) {
		logger.error("Single upload error:", error);
		res.status(500).json({
			success: false,
			message: "Upload failed"
		});
	}
};

/* ================= MULTIPLE FILES ================= */

export const processMultipleImage = async (req, res, next) => {
	try {
		if (!req.files || req.files.length === 0) {
			req.sizesWithImages = [];
			return next();
		}

		const uploadResults = await Promise.all(
			req.files.map((file) => {
				const isImg = isImage(file.mimetype);

				return uploadBufferStream(file.buffer, {
					...(isImg ? imageUploadOptions : videoUploadOptions),
					resource_type: isImg ? "image" : "auto"
				});
			})
		);

		req.sizesWithImages = uploadResults.map(r => r.secure_url);
		next();
	} catch (error) {
		logger.error("Multiple upload error:", error);
		res.status(500).json({
			success: false,
			message: "Internal Server Error"
		});
	}
};

export const processAllImages = async (req, res, next) => {
	try {
		const sizes = JSON.parse(req.body.sizes || "[]");
		const files = req.files || [];

		if (!files.length) {
			req.sizesWithImages = sizes;
			return next();
		}

		const uploaded = await Promise.all(
			files.map((file) => {
				const isImg = isImage(file.mimetype);

				return uploadBufferStream(file.buffer, {
					...(isImg ? imageUploadOptions : videoUploadOptions),
					resource_type: isImg ? "image" : "auto"
				});
			})
		);

		let index = 0;

		for (const size of sizes) {
			for (const color of size.colors) {
				color.images = [];
				const count = color.imagesCount || 1;

				for (let i = 0; i < count; i++) {
					if (uploaded[index]) {
						color.images.push(uploaded[index].secure_url);
						index++;
					}
				}
			}
		}

		req.sizesWithImages = sizes;
		next();
	} catch (error) {
		logger.error("processAllImages error:", error);
		res.status(500).json({
			success: false,
			message: "Error processing images"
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

			// If this is the last chunk, process the full file
			if (numericIndex === numericTotal - 1) {
				let fileToUpload = tempFilePath;
				const publicId = `openbeam/${Date.now()}-${path.basename(fileToUpload)}`;
				const result = await uploadToCloudinary(fileToUpload, {
					folder: "openbeam/media",
					publicId,
					resourceType: type === "video" ? "video" : "image",
				});

				// Cleanup assembled chunk file and any leftover .part
				await fs.promises.unlink(tempFilePath).catch(() => {});
				// return res.json({ url: result.url, publicId: result.publicId });
				req.uploadedFile = result;
				req.metadata = metadata ? JSON.parse({
					...metadata,
					resource_type: type === "video" ? "video" : "image"
				}) : {};
				return next();
			}

			// If not last chunk, just acknowledge
			return res.json({ message: `Chunk ${chunkIndex} received` });
		}

		// Normal single-file upload (image/video)
		const filePath = req.file.path;
		const publicId = `openbeam/${Date.now()}-${req.file.originalname}`;
		const result = await uploadToCloudinary(filePath, {
			folder: "openbeam/media",
			publicId,
			resourceType: type === "video" ? "video" : "image",
		});

		req.uploadedFile = result;
		req.metadata = metadata ? JSON.parse({
			...metadata,
			resource_type: type === "video" ? "video" : "image"
		}) : {};
		next();
	} catch (error) {
		logger.error("Chunk upload error:", error);
		res.status(500).json({ message: "Chunk upload failed" });
	}
};