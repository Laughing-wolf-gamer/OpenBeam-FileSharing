import mongoose from 'mongoose';
import fs from 'fs/promises';
import path from 'path';
import 'dotenv/config';

import File from '../models/File.model.js';
import { UPLOAD_DIR } from './multer.utils.js';

// Prefer env var, fallback to existing value
const MONGO_URI = process.env.MONGO_URI || `mongodb+srv://laughingwolfgamer:Amsp99@cluster0.zydvape.mongodb.net/beam-drop?retryWrites=true&w=majority&appName=Cluster0`;

/**
 * Normalize a path for consistent comparison (Windows safe).
 */
function normalizePath(p) {
  return path.normalize(p).replace(/\\/g, '/').toLowerCase();
}

/**
 * Build candidate local paths for a File document.
 * Tries filePath as-is, and common variants under UPLOAD_DIR.
 */
function getCandidateLocalPaths(doc) {
  const candidates = new Set();

  if (doc.filePath) {
    candidates.add(doc.filePath);
    candidates.add(path.join(UPLOAD_DIR, doc.filePath));
  }

  if (doc.folderPath && doc.filename) {
    candidates.add(path.join(UPLOAD_DIR, doc.folderPath, doc.filename));
  } else if (doc.filename) {
    candidates.add(path.join(UPLOAD_DIR, doc.filename));
  }

  // Normalize
  return Array.from(candidates).map(normalizePath);
}

async function pathExists(p) {
  try {
    await fs.stat(p);
    return true;
  } catch {
    return false;
  }
}

async function simpleFolderCleanup({ removeOrphanFiles = false, dryRun = false } = {}) {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('[CLEANUP] Connected to MongoDB');

    // Fetch all file documents (not folders)
    const dbFiles = await File.find({ fileType: 'file' }, 'fileId filePath folderPath filename');
    console.log(`[CLEANUP] Loaded ${dbFiles.length} DB file docs`);

    // Orphan DB docs: filePath not present locally
    let orphanDbCount = 0;
    for (const doc of dbFiles) {
      const candidates = getCandidateLocalPaths(doc);
      const anyExists = await Promise.any(
        candidates.map(async (p) => (await pathExists(p)) ? p : Promise.reject())
      ).then(() => true).catch(() => false);

      if (!anyExists) {
        if (dryRun) {
          console.log(`[CLEANUP][DRY] Would remove DB record (missing file): id=${doc._id} filePath=${doc.filePath}`);
        } else {
          await File.deleteOne({ _id: doc._id });
          console.log(`[CLEANUP] Removed DB record (missing file): id=${doc._id}`);
          orphanDbCount++;
        }
      }
    }
    console.log(`[CLEANUP] ${dryRun ? 'Would remove' : 'Removed'} ${orphanDbCount} orphan DB records`);

    // Optionally remove local files that have no DB entry (use filePath matching)
    if (removeOrphanFiles) {
      // Build a set of normalized candidate DB paths for fast membership checks
      const dbPathSet = new Set();
      for (const doc of dbFiles) {
        for (const p of getCandidateLocalPaths(doc)) {
          dbPathSet.add(p);
        }
      }

      // Scan local upload directory
      let orphanLocalCount = 0;
      const entries = await fs.readdir(UPLOAD_DIR, { withFileTypes: true });
      const localFolders = entries.filter(e => e.isDirectory()).map(e => e.name);

      for (const folderName of localFolders) {
        const folderPath = path.join(UPLOAD_DIR, folderName);
        const files = await fs.readdir(folderPath, { withFileTypes: true });

        for (const file of files) {
          if (!file.isFile()) continue;

          const fullPath = path.join(folderPath, file.name);
          const normalized = normalizePath(fullPath);

          if (!dbPathSet.has(normalized)) {
            if (dryRun) {
              console.log(`[CLEANUP][DRY] Would remove orphan local file: ${fullPath}`);
            } else {
              await fs.rm(fullPath, { force: true });
              console.log(`[CLEANUP] Removed orphan local file: ${fullPath}`);
              orphanLocalCount++;
            }
          }
        }
      }

      console.log(`[CLEANUP] ${dryRun ? 'Would remove' : 'Removed'} ${orphanLocalCount} orphan local files`);
    }

    await mongoose.disconnect();
    console.log('[CLEANUP] Disconnected from MongoDB');
  } catch (err) {
    console.error('[CLEANUP][ERROR]', err.message);
    try {
      await mongoose.disconnect();
    } catch {}
  }
}

// Usage: node simpleFolderCleanup.js [--remove-orphan-files] [--dry-run]
const removeOrphanFiles = process.argv.includes('--remove-orphan-files');
const dryRun = process.argv.includes('--dry-run');
simpleFolderCleanup({ removeOrphanFiles, dryRun });