import mongoose from 'mongoose';
import fs from 'fs/promises';
import path from 'path';
import 'dotenv/config';

import File from '../models/File.model.js';
import { UPLOAD_DIR } from './multer.utils.js';
const MONGO_URI = `mongodb+srv://laughingwolfgamer:Amsp99@cluster0.zydvape.mongodb.net/beam-drop?retryWrites=true&w=majority&appName=Cluster0`;
export default class LocalOrphanFileCleaner {
  constructor({ mongoUri = MONGO_URI, uploadDir = UPLOAD_DIR, dryRun = false } = {}) {
    this.mongoUri = mongoUri;
    this.uploadDir = uploadDir;
    this.dryRun = dryRun;
  }

  async connect() {
    await mongoose.connect(this.mongoUri);
    console.log('[CLEANUP] Connected to MongoDB');
  }

  async disconnect() {
    await mongoose.disconnect();
    console.log('[CLEANUP] Disconnected from MongoDB');
  }

  async getDbFileIds() {
    // Matches your existing logic: treat non-'file' types as actual files
    const docs = await File.find({ fileType: { $ne: 'file' } }, { fileId: 1 });
    return docs.map(d => d.fileId);
  }

  async getLocalFiles() {
    const entries = await fs.readdir(this.uploadDir, { withFileTypes: true });
    const folders = entries.filter(e => e.isDirectory()).map(e => e.name);
    const localFiles = [];
    for (const folder of folders) {
      const folderPath = path.join(this.uploadDir, folder);
      const files = await fs.readdir(folderPath, { withFileTypes: true });
      for (const f of files) {
        if (f.isFile()) {
          const fileId = f.name;
          localFiles.push({ fileId, filePath: path.join(folderPath, fileId) });
        }
      }
    }
    return localFiles;
  }

  async removeOrphanLocalFiles() {
    const dbFileIds = await this.getDbFileIds();
    const localFiles = await this.getLocalFiles();

    let count = 0;
    for (const lf of localFiles) {
      if (!dbFileIds.includes(lf.fileId)) {
        if (this.dryRun) {
          console.log(`[CLEANUP][DRY] Would remove: ${lf.filePath}`);
        } else {
          await fs.rm(lf.filePath, { force: true });
          console.log(`[CLEANUP] Removed orphan local file: ${lf.filePath}`);
          count++;
        }
      }
    }
    console.log(`[CLEANUP] ${this.dryRun ? 'Would remove' : 'Removed'} ${count} orphan local files`);
  }

  async run() {
    try {
      await this.connect();
      await this.removeOrphanLocalFiles();
    } catch (err) {
      console.error('[CLEANUP][ERROR]', err.message);
    } finally {
      await this.disconnect();
    }
  }
}

// CLI usage
if (process.argv[1] && process.argv[1].endsWith('LocalOrphanFileCleaner.js')) {
  const dryRun = process.argv.includes('--dry-run');
  const mongoUri = process.env.MONGO_URI || process.env.MONGODB_URI;
  const cleaner = new LocalOrphanFileCleaner({ mongoUri, dryRun });
  cleaner.run();
}