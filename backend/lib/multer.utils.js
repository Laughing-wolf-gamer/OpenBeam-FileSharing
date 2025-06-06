import path from 'path';
import { fileURLToPath } from 'url';
import multer from 'multer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Move up one level to parent directory
const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');

const upload = multer({
	storage: multer.memoryStorage(),
	limits: { fileSize: 10485760 }, // 10MB per file
});

export { upload, UPLOAD_DIR };
