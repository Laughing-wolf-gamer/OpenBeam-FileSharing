import multer from 'multer';
import { dirname, join, extname } from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Root directory for uploads
const UPLOAD_ROOT_DIR = join(__dirname, 'uploads');

// Ensure the root upload directory exists
if (!fs.existsSync(UPLOAD_ROOT_DIR)) {
	fs.mkdirSync(UPLOAD_ROOT_DIR, { recursive: true });
}

// Configure Multer storage
const storage = multer.diskStorage({
	destination: (req, file, cb) => {
		// Create a unique directory per upload
		const buildId = Date.now().toString();
		const buildPath = join(UPLOAD_ROOT_DIR, buildId);

		if (!fs.existsSync(buildPath)) {
			fs.mkdirSync(buildPath, { recursive: true });
		}

		// Attach for later use
		req.buildPath = buildPath;
		req.buildId = buildId;

		cb(null, buildPath);
	},
	filename: (req, file, cb) => {
		const ext = extname(file.originalname);
		const baseName = Date.now(); // or use path.basename(file.originalname, ext)
		cb(null, `${baseName}${ext}`);
	}
});

// Allow all file types
const upload = multer({
	storage: storage,
	limits: { fileSize: 100 * 1024 * 1024 }, // Up to 100 MB
	fileFilter: (req, file, cb) => {
		// Accept all types (optionally add specific checks here)
		cb(null, true);
	}
});

export { upload, UPLOAD_ROOT_DIR };
