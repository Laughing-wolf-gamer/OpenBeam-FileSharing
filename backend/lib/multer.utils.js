/* import path from 'path';
import { fileURLToPath } from 'url';
import multer from 'multer';
import os from 'os';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Move up one level to parent directory
const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');

// Ensure uploads dir exists
if (!fs.existsSync(UPLOAD_DIR)) {
  	fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// Use disk storage to avoid storing chunks in RAM
const storage = multer.diskStorage({
	destination: (_req, _file, cb) => {
		// Use OS temp; controllers will move/copy to final chunk path
		cb(null, os.tmpdir());
	},
	filename: (_req, file, cb) => {
		// unique temp name
		cb(null, `${Date.now()}-${Math.random().toString(36).slice(2)}-${file.originalname || 'chunk'}`);
	}
});

// Optional per-chunk cap (keep >= your CHUNK_SIZE). Example: 32MB
const upload = multer({
	storage,
	limits: {
		fileSize: 32 * 1024 * 1024,
	},
});

export { upload, UPLOAD_DIR };
 */
 import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";
import Busboy from "busboy";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Upload folder
const UPLOAD_DIR = path.join(__dirname, "..", "uploads");

// Ensure uploads directory exists
if (!fs.existsSync(UPLOAD_DIR)) {
  	fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

/**
 * Busboy middleware (replaces Multer)
 * - Streams file directly to disk
 * - No RAM usage
 * - Perfect for chunk uploads
 */
export function upload(req, res, next) {
	const busboy = Busboy({ headers: req.headers });

	req.files = {}; // store files info
	req.body = {};  // store text fields

	busboy.on("file", (fieldname, file, info) => {
		const { filename } = info;

		const tempPath = path.join(
		UPLOAD_DIR,
		`${Date.now()}-${Math.random().toString(36).slice(2)}-${filename}`
		);

		const writeStream = fs.createWriteStream(tempPath);

		file.pipe(writeStream);

		writeStream.on("close", () => {
		req.files[fieldname] = {
			filename,
			path: tempPath,
			mimeType: info.mimeType,
		};
		});
	});

	busboy.on("field", (name, value) => {
		req.body[name] = value;
	});

	busboy.on("finish", () => {
		next(); // Move to controller
	});

	req.pipe(busboy);
}

export { UPLOAD_DIR };
