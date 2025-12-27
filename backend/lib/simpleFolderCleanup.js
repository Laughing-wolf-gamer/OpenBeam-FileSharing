import mongoose from 'mongoose';
import fs from 'fs/promises';
import path from 'path';
import 'dotenv/config';

import File from '../models/File.model.js';
import { UPLOAD_DIR } from './multer.utils.js';

const MONGO_URI = `mongodb+srv://laughingwolfgamer:Amsp99@cluster0.zydvape.mongodb.net/beam-drop?retryWrites=true&w=majority&appName=Cluster0`;

async function simpleFolderCleanup({ removeOrphanFiles = false, dryRun = false } = {}) {
    try {
        await mongoose.connect(MONGO_URI);
        console.log('[CLEANUP] Connected to MongoDB');

        // Get all folders in MongoDB (assuming fileType: 'folder')
        const dbFolders = await File.find({ fileType: 'file' });
        const dbFolderIds = dbFolders.map(f => f.fileId);

        // Get all folder names in the upload directory
        const entries = await fs.readdir(UPLOAD_DIR, { withFileTypes: true });
        const localFolders = entries.filter(e => e.isDirectory()).map(e => e.name);

        // Find folders in DB that do not exist locally
        const orphanedDbFolders = dbFolderIds.filter(id => !localFolders.includes(id));

        // Remove orphaned folders from MongoDB
        let removedDbFolderCount = 0;
        for (const folderId of orphanedDbFolders) {
            if (dryRun) {
                console.log(`[CLEANUP][DRY] Would remove folder from DB: ${folderId}`);
            } else {
                await File.deleteMany({ fileId: folderId, fileType: 'file' });
                console.log(`[CLEANUP] Removed folder from DB: ${folderId}`);
                removedDbFolderCount++;
            }
        }
        console.log(`[CLEANUP] ${dryRun ? 'Would remove' : 'Removed'} ${removedDbFolderCount} orphaned DB folders`);

        // Optionally remove files not in MongoDB
        if (removeOrphanFiles) {
            let removedLocalFileCount = 0;
            const dbFileIds = (await File.find({ fileType: { $ne: 'file' } })).map(f => f.fileId);
            for (const folderName of localFolders) {
                const folderPath = path.join(UPLOAD_DIR, folderName);
                const files = await fs.readdir(folderPath, { withFileTypes: true });
                for (const file of files) {
                    if (file.isFile()) {
                        const fileId = file.name;
                        if (!dbFileIds.includes(fileId)) {
                            const filePath = path.join(folderPath, fileId);
                            if (dryRun) {
                                console.log(`[CLEANUP][DRY] Would remove orphan file: ${filePath}`);
                            } else {
                                await fs.rm(filePath, { force: true });
                                console.log(`[CLEANUP] Removed orphan file: ${filePath}`);
                                removedLocalFileCount++;
                            }
                        }
                    }
                }
            }
            console.log(`[CLEANUP] ${dryRun ? 'Would remove' : 'Removed'} ${removedLocalFileCount} orphan local files`);
        }

        await mongoose.disconnect();
        console.log('[CLEANUP] Disconnected from MongoDB');
    } catch (err) {
        console.error('[CLEANUP][ERROR]', err.message);
    }
}

// Usage: node simpleFolderCleanup.js [--remove-orphan-files] [--dry-run]
const removeOrphanFiles = process.argv.includes('--remove-orphan-files');
const dryRun = process.argv.includes('--dry-run');
simpleFolderCleanup({ removeOrphanFiles, dryRun });