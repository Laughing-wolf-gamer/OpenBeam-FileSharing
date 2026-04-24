import mongoose from 'mongoose';
import fs from 'fs/promises';
import path from 'path';
import 'dotenv/config';
import File from '../models/File.model.js';
import { UPLOAD_DIR } from '../middleware/uploader.middleware.js';


const MONGO_URI =
  process.env.MONGO_URI ||
  process.env.MONGODB_URI ||
  `mongodb+srv://laughingwolfgamer:Amsp99@cluster0.zydvape.mongodb.net/beam-drop?retryWrites=true&w=majority&appName=Cluster0`;

function resolveFilePath(filePath) {
  if (!filePath) return null;
  return path.isAbsolute(filePath) ? filePath : path.join(UPLOAD_DIR, filePath);
}

async function pathExists(p) {
  if (!p) return false;
  try {
    await fs.stat(p);
    return true;
  } catch {
    return false;
  }
}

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

  async removeDbRecordsWithMissingLocalFile() {
    const docs = await File.find({ fileType: 'file' }, { _id: 1, filePath: 1 });
    console.log(`[CLEANUP] Loaded ${docs.length} DB file docs`);

    let removed = 0;
    for (const doc of docs) {
      const localPath = resolveFilePath(doc.filePath);
      const exists = await pathExists(localPath);

      if (!exists) {
        if (this.dryRun) {
          console.log(`[CLEANUP][DRY] Would delete DB record: id=${doc._id} filePath=${doc.filePath}`);
        } else {
          await File.deleteOne({ _id: doc._id });
          console.log(`[CLEANUP] Deleted DB record (missing local file): id=${doc._id}`);
          removed++;
        }
      }
    }

    console.log(`[CLEANUP] ${this.dryRun ? 'Would delete' : 'Deleted'} ${removed} DB records with missing local files`);
  }

  async run() {
    try {
      await this.connect();
      await this.removeDbRecordsWithMissingLocalFile();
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
  const mongoUri = process.env.MONGO_URI || process.env.MONGODB_URI || MONGO_URI;
  const cleaner = new LocalOrphanFileCleaner({ mongoUri, dryRun });
  cleaner.run();
}