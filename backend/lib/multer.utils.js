import path from 'path';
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
