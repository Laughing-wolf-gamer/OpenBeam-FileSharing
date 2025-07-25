import path, { extname } from 'path';
import { db } from './firebaseAdmin.js';
import logger from './lib/winston.utils.js';

export const processUploadFirebase = async (req, res) => {
    const file = req.file;

    if (!file) {
        return res.status(400).json({ success: false, message: 'No file uploaded.' });
    }

    try {
        const folderName = req.buildId;
        const originalExt = extname(file.originalname).toLowerCase();

        const metadata = {
            path: `uploads/${folderName}/${file.filename}`,
            name: file.originalname,
            uploadedAt: new Date().toISOString(),
            type: originalExt,
        };

        await db.collection('game_uploads').doc(folderName).set({
            buildId: folderName,
            files: [metadata],
            uploadedAt: new Date().toISOString(),
            url: `/uploads/${folderName}/${file.filename}`,
        });

        res.status(200).json({
            success: true,
            message: 'File uploaded and metadata saved to Firestore.',
            buildId: folderName,
            url: `/uploads/${folderName}/${file.filename}`,
        });
    } catch (err) {
		logger.error('Upload error:' + err.message);
        res.status(500).json({ success: false, message: 'Server error during file processing.' });
    }
};
