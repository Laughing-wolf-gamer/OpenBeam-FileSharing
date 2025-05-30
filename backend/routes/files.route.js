// routes/files.js
import { Router } from 'express';
import multer, { diskStorage } from 'multer';
import { nanoid } from 'nanoid';
const router = Router();
import { extname } from 'path';
import File from '../models/File.model.js';

// Store files locally
const storage = diskStorage({
  destination: './uploads/',
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${nanoid(6)}${extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});
const upload = multer({ storage });

router.post('/upload', upload.single('file'), async (req, res) => {
  const file = new File({
    filename: req.file.filename,
    path: req.file.path,
    size: req.file.size,
    uuid: nanoid(10),
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24h expiry
  });
  await file.save();
  return res.json({ downloadLink: `${process.env.BASE_URL}/download/${file.uuid}` });
});

router.get('/download/:uuid', async (req, res) => {
  const file = await File.findOne({ uuid: req.params.uuid });
  if (!file) return res.status(404).send('Link expired or file not found.');
  return res.download(file.path, file.filename);
});

export default router;
