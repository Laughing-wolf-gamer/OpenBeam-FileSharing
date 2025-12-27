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
 * Resolve a filePath from DB to an absolute local path under UPLOAD_DIR if needed.
 */
function resolveFilePath(filePath) {
  if (!filePath) return null;
  const absolute = path.isAbsolute(filePath) ? filePath : path.join(UPLOAD_DIR, filePath);
  return normalizePath(absolute);
}

async function pathExists(p) {
  try {
    await fs.stat(p);
    return true;
  } catch {
    return false;
  }
}

/**
 * Recursively list all files under a directory.
 */
async function listAllFiles(rootDir) {
  const result = [];
  const stack = [rootDir];

  while (stack.length) {
    const dir = stack.pop();
    let entries;
    try {
      entries = await fs.readdir(dir, { withFileTypes: true });
    } catch {
      continue;
    }

    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        stack.push(full);
      } else if (entry.isFile()) {
        result.push(full);
      }
    }
  }
  return result;
}

async function simpleFolderCleanup({ removeOrphanFiles = false, dryRun = false } = {}) {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('[CLEANUP] Connected to MongoDB');

    // Fetch all file documents (not folders)
    const dbFiles = await File.find({ fileType: 'file' }, 'fileId filePath');
    console.log(`[CLEANUP] Loaded ${dbFiles.length} DB file docs`);

    // Orphan DB docs: resolved filePath not present locally
    let orphanDbCount = 0;
    for (const doc of dbFiles) {
      const resolved = resolveFilePath(doc.filePath);
      if (!resolved) continue;

      const exists = await pathExists(resolved);
      if (!exists) {
        if (dryRun) {
          console.log(`[CLEANUP][DRY] Would remove DB record (missing local file): id=${doc._id} filePath=${doc.filePath}`);
        } else {
          await File.deleteOne({ _id: doc._id });
          console.log(`[CLEANUP] Removed DB record (missing local file): id=${doc._id}`);
          orphanDbCount++;
        }
      }
    }
    console.log(`[CLEANUP] ${dryRun ? 'Would remove' : 'Removed'} ${orphanDbCount} orphan DB records`);

    // Remove local files that have no DB entry, using filePath only
    if (removeOrphanFiles) {
      // Build set of normalized resolved DB file paths
      const dbPathSet = new Set();
      for (const doc of dbFiles) {
        const resolved = resolveFilePath(doc.filePath);
        if (resolved) dbPathSet.add(resolved);
      }

      // List all local files under UPLOAD_DIR
      const allLocalFiles = await listAllFiles(UPLOAD_DIR);
      let orphanLocalCount = 0;

      for (const fullPath of allLocalFiles) {
        const normalized = normalizePath(fullPath);
        if (!dbPathSet.has(normalized)) {
          if (dryRun) {
            console.log(`[CLEANUP][DRY] Would remove orphan local file (no DB filePath): ${fullPath}`);
          } else {
            await fs.rm(fullPath, { force: true });
            console.log(`[CLEANUP] Removed orphan local file (no DB filePath): ${fullPath}`);
            orphanLocalCount++;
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