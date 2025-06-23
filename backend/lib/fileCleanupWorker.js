import mongoose from 'mongoose';
import { parentPort } from 'worker_threads';
import fsExtra from 'fs-extra';
import File from '../models/File.model.js';
import User from '../models/user.model.js';
import dotenv from 'dotenv';

dotenv.config();

const { remove } = fsExtra;
const MONGO_URI = process.env.MONGO_URI || 'your_fallback_mongodb_uri';

const cleanupExpiredFiles = async () => {
    console.log('[WORKER] Connecting to MongoDB...');

    try {
        await mongoose.connect(MONGO_URI);

        console.log('[WORKER] Connected to MongoDB');

        const now = new Date();

        const expiredFiles = await File.find({ expiresAt: { $lte: now } });
        console.log(`[WORKER] Found ${expiredFiles.length} expired files to delete.`);

        for (const file of expiredFiles) {
            try {
                if (file.filePath) {
                    await remove(file.filePath);
                    console.log(`[WORKER][DELETED] File: ${file.filename || file.filePath}`);
                }

                if (file.userId) {
                    const user = await User.findById(file.userId);
                    if (user) {
                        user.currentUploadedSize = Math.max(0, (user.currentUploadedSize || 0) - file.size);
                        await user.save();
                        console.log(`[WORKER] Updated user ${user._id} uploaded size.`);
                    }
                }

                await File.deleteOne({ _id: file._id });
                console.log(`[WORKER][DELETED] DB entry for file: ${file.filename || file._id}`);
            } catch (err) {
                console.error(`[WORKER][ERROR] Failed to delete file ${file.filename || file._id}:`, err);
            }
        }

        await mongoose.disconnect();
        console.log('[WORKER] Disconnected from MongoDB');
        parentPort.postMessage('done');
    } catch (err) {
        console.error('[WORKER][DB ERROR]', err);
        parentPort.postMessage({ error: err.message });
    }
};

parentPort.on('message', (msg) => {
    if (msg === 'runCleanup') {
        cleanupExpiredFiles();
    }
});
