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

const UPLOAD_DIR = path.join(__dirname, "..", "uploads");

// ensure base dir exists
if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

export function upload(req, res, next) {
    const busboy = Busboy({ headers: req.headers });

    req.files = {};
    req.body = {};

    const writeOperations = []; // track all async writes

    busboy.on("file", (fieldname, file, info) => {
        const { filename, mimeType } = info;

        const tempName =
            `${Date.now()}-${crypto.randomUUID()}-${filename}`;

        const tempPath = path.join(UPLOAD_DIR, tempName);

        const writeStream = fs.createWriteStream(tempPath);

        file.pipe(writeStream);

        // store promise so we wait for all writes
        const writePromise = new Promise((resolve, reject) => {
            writeStream.on("finish", resolve);
            writeStream.on("error", reject);
            file.on("error", reject);
        });

        writeOperations.push(writePromise);

        req.files[fieldname] = {
            originalName: filename,
            path: tempPath,
            mimeType
        };
    });

    busboy.on("field", (name, value) => {
        req.body[name] = value;
    });

    busboy.on("finish", async () => {
        try {
            await Promise.all(writeOperations);  // WAIT for all chunks written
            next();
        } catch (err) {
            console.error("Upload error:", err);
            res.status(500).json({ error: "Upload failed" });
        }
    });

    req.pipe(busboy);
}

export { UPLOAD_DIR };

