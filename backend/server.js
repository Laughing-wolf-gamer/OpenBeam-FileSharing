// server.js
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import multer, { memoryStorage } from 'multer';
import cors from 'cors';
// import { ensureDir, writeFile, readdir, createWriteStream, readFile, remove } from 'fs-extra';
import fsExtra from 'fs-extra';
const { ensureDir, writeFile, readdir, createWriteStream, readFile, remove } = fsExtra;

// Get __filename and __dirname equivalents
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Now you can safely use __dirname
const app = express();
app.use(cors());
app.use(express.json());

const UPLOAD_DIR = path.join(__dirname, 'uploads');

const storage = memoryStorage();
const upload = multer({ storage });

app.post('/api/upload-chunk', upload.single('chunk'), async (req, res) => {
    const fileId = req.headers['file-id'];
    const chunkNumber = req.headers['chunk-number'];

    const chunkDir = path.join(UPLOAD_DIR, fileId);
    await ensureDir(chunkDir);

    const chunkPath = path.join(chunkDir, chunkNumber);
    await writeFile(chunkPath, req.file.buffer);
    res.sendStatus(200);
});

app.post('/api/merge', async (req, res) => {
    const { fileId, filename } = req.body;
    const chunkDir = path.join(UPLOAD_DIR, fileId);
    const filePath = path.join(UPLOAD_DIR, `${Date.now()}-${filename}`);

    const chunkFiles = await readdir(chunkDir);
    const sortedChunks = chunkFiles.sort((a, b) => Number(a) - Number(b));

    const writeStream = createWriteStream(filePath);

    for (const chunk of sortedChunks) {
        const chunkPath = path.join(chunkDir, chunk);
        const buffer = await readFile(chunkPath);
        writeStream.write(buffer);
    }

    writeStream.end();
    writeStream.on('finish', async () => {
        await remove(chunkDir); // Clean up
        res.json({ fileUrl: `http://localhost:5000/files/${path.basename(filePath)}` });
    });
});

// Serve uploaded files
app.use('/files', express.static(UPLOAD_DIR));

app.listen(5000, () => console.log('Server listening on port 5000'));
