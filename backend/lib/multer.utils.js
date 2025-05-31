import path from 'path';
import { fileURLToPath } from 'url';
import multer, { memoryStorage } from 'multer';
import fsExtra from 'fs-extra';
const { ensureDir, writeFile, readdir, createWriteStream, readFile, remove } = fsExtra;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const UPLOAD_DIR = path.join(__dirname, 'uploads');

const storage = memoryStorage();
const upload = multer({
	storage: multer.memoryStorage(),
	limits: { fileSize: 10485760 }, // e.g., 10MB per chunk (safe default)
});


export { upload, UPLOAD_DIR };