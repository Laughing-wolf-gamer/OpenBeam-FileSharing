import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";
import Busboy from "busboy";
import logger from "./winston.utils.js";
import crypto from "crypto"; // <-- ensure randomUUID available in Node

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
            logger.error("Upload error:", err);
            res.status(500).json({ error: "Upload failed" });
        }
    });

    req.pipe(busboy);
}

export { UPLOAD_DIR };

