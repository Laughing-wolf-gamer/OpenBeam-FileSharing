import mongoose from 'mongoose';
import { parentPort } from 'worker_threads';
import fsExtra from 'fs-extra';
import path from 'path';
import fs from 'fs/promises';

import File from '../models/File.model.js';
import User from '../models/user.model.js';
import logger from './winston.utils.js';
import 'dotenv/config';
import redis from './connectRed.js';

const { remove, pathExists } = fsExtra;

const STALE_UPLOAD_TIMEOUT_SEC = 1800; // 30 min (adjust as needed)
const LOCK_FILENAME = process.env.LOCK_FILENAME || '.upload.lock';


const MONGO_URI = process.env.MONGO_URI;
const UPLOAD_DIR = process.env.UPLOAD_DIR || path.resolve('uploads');
const LAST_RUN_FILE = path.resolve('last_cleanup_run.txt');
const ACTIVE_UPLOAD_MARKER = path.join(UPLOAD_DIR, '.uploads-active');
const CLEAN_ABANDONED_FILES = process.env.CLEAN_ABANDONED_FILES === 'true'; // default false
const ACTIVE_GRACE_MS = Number(process.env.ACTIVE_GRACE_MS || (5 * 60 * 1000)); // 5 min
const RUN_INTERVAL_MS = Number(process.env.CLEANUP_INTERVAL_MS || 24 * 60 * 60 * 1000); // default 24h



const canRunNow = async () => {
	try {
		const raw = await fs.readFile(LAST_RUN_FILE, 'utf8');
		const last = Number(raw.trim());
		if (Number.isFinite(last)) {
			return (Date.now() - last) >= RUN_INTERVAL_MS;
		}
	} catch(err) {
		logger.error('[WORKER] No previous run record found; proceeding with cleanup.' + err.message);
	}
	return true;
};

const markRunNow = async () => {
  	try { await fs.writeFile(LAST_RUN_FILE, String(Date.now()), 'utf8'); } catch {}
};

const uploadsActive = async () => {
    try {
        if (!(await pathExists(ACTIVE_UPLOAD_MARKER))) return false;
        const st = await fs.lstat(ACTIVE_UPLOAD_MARKER);
        const fresh = (Date.now() - st.mtimeMs) < ACTIVE_GRACE_MS;
        if (!fresh) return false;
        const entries = await fs.readdir(UPLOAD_DIR, { withFileTypes: true });
        for (const e of entries) {
            if (e.isDirectory()) {
                const lockPath = path.join(UPLOAD_DIR, e.name, LOCK_FILENAME);
                if (await pathExists(lockPath)) return true;
            }
        }
        return fresh;
    } catch (err) {
        logger.error('[WORKER] Error checking active uploads: ' + err.message);
        return false;
    }
};

const cleanupExpiredFiles = async () => {
    const allowed = await canRunNow();
    if (!allowed) {
        logger.info(`[WORKER] Skipping cleanup; last run was within ${Math.round(RUN_INTERVAL_MS/3600000)}h.`);
        parentPort.postMessage('skipped');
        return;
    }
    await markRunNow();

    logger.info('[WORKER] Connecting to MongoDB...');
    try {
        await mongoose.connect(MONGO_URI);
        logger.info('[WORKER] Connected to MongoDB');
        const now = new Date();
        const expiredFiles = await File.find({ expiresAt: { $lte: now } });
        logger.info(`[WORKER] Found ${expiredFiles.length} expired files to delete.`);

        const deletedFileIds = new Set();
        const touchedFolderIds = new Set();

        // Batch file deletions
        // const redis = (await import('./connectRed.js')).default;
        await Promise.all(expiredFiles.map(async (file) => {
            try {
                // Check if file is part of an active zip merge (Redis lock)
                const lockKey = `zipmerge:${file.fileId}`;
                const keys = await redis.keys('zipmerge:*');
                let locked = false;
                for (const key of keys) {
                    const ids = key.replace('zipmerge:', '').split(',');
                    if (ids.includes(file.fileId)) {
                        locked = true;
                        break;
                    }
                }
                if (locked) {
                    logger.info(`[WORKER][SKIP] File ${file.fileId} is locked for zip merge, skipping cleanup.`);
                    return;
                }
                if (file.filePath && (await pathExists(file.filePath))) {
                    await remove(file.filePath);
                    logger.info(`[WORKER][DELETED] File: ${file.filename || file.filePath}`);
                }
                if (file.userId) {
                    const user = await User.findById(file.userId);
                    if (user) {
                        user.currentUploadedSize = Math.max(0, (user.currentUploadedSize || 0) - file.size);
                        await user.save();
                        logger.info(`[WORKER] Updated user ${user._id} uploaded size.`);
                    }
                }
                if(file.fileType === 'folder') touchedFolderIds.add(file.fileId);
                deletedFileIds.add(String(file._id));
                await File.deleteOne({ _id: file._id });
                logger.info(`[WORKER][DELETED] DB entry for file: ${file.filename || file._id}`);
            } catch (err) {
                logger.error(`[WORKER][ERROR] Failed to delete file ${file.filename || file._id}: ${err.message}`);
            }
        }));

        // Batch folder deletions
        await Promise.all(Array.from(touchedFolderIds).map(async (folderId) => {
            const folderPath = path.join(UPLOAD_DIR, folderId);
            try {
                if (await pathExists(folderPath)) {
                    await remove(folderPath);
                    logger.info(`[WORKER][FOLDER DELETED] Entire folder removed: ${folderPath}`);
                }
            } catch (err) {
                logger.error(`[WORKER][ERROR] Failed to delete folder: ${folderPath}, Error: ${err.message}`);
            }
        }));

        // Abandoned file cleanup gated
        if (!CLEAN_ABANDONED_FILES) {
            logger.info('[WORKER] Skipping abandoned file removal (env disabled).');
        } else if (await uploadsActive()) {
            logger.info('[WORKER] Skipping abandoned file removal (active uploads).');
        } else {
            const allFilesInDir = await fs.readdir(UPLOAD_DIR);
            await Promise.all(allFilesInDir.map(async (fileName) => {
                const fullPath = path.join(UPLOAD_DIR, fileName);
                let stat;
                try { stat = await fs.lstat(fullPath); } catch { return; }
                if (!stat.isFile()) return;
                const dbFile = await File.findOne({ filePath: fullPath });
                if (!dbFile) {
                    await remove(fullPath).catch(()=>{});
                    logger.info(`[WORKER][ABANDONED FILE DELETED] File: ${fullPath}`);
                }
            }));
        }

        await removeOrphanedFolders();
        await removeStaleUploadFolders();
        await mongoose.disconnect();
        logger.info('[WORKER] Disconnected from MongoDB');
        parentPort.postMessage('done');
    } catch (err) {
        logger.error(`[WORKER][DB ERROR] ${err.message}`);
        parentPort.postMessage({ error: err.message });
    }
};
const removeOrphanedFolders = async () => {
	const dirs = await fs.readdir(UPLOAD_DIR);
	for (const dir of dirs) {
		const fullPath = path.join(UPLOAD_DIR, dir);
		const stat = await fs.lstat(fullPath);
		if (stat.isDirectory()) {
			const hasFiles = await File.exists({ fileId: dir });
			if (!hasFiles) {
				await remove(fullPath);
				logger.info(`[WORKER][ORPHAN DELETED] Folder: ${fullPath}`);
			}
		}
	}
};


const removeStaleUploadFolders = async () => {
    logger.info("[WORKER] Running removeStaleUploadFolders...");
    try {
        const pathExisted = await pathExists(UPLOAD_DIR);
        if (!pathExisted) return;

        const dirs = await fs.readdir(UPLOAD_DIR);
        const now = Date.now();

        for (const dir of dirs) {
            const fullPath = path.join(UPLOAD_DIR, dir);
            let stat;
            try { stat = await fs.lstat(fullPath); } catch { continue; }

            if (!stat.isDirectory()) continue;

            // Skip if a file record exists (already merged / persisted)
            const fileExists = await File.exists({ fileId: dir });
            if (fileExists) continue;

            const lockPath = path.join(fullPath, LOCK_FILENAME);
            const hasLock = await pathExists(lockPath);
            if (hasLock) {
                let lockStat;
                try { lockStat = await fs.lstat(lockPath); } catch { lockStat = null; }
                if (lockStat) {
                    const ageSec = (now - lockStat.mtimeMs) / 1000;
                    if (ageSec < STALE_UPLOAD_TIMEOUT_SEC) {
                        logger.info(`[WORKER] Skipping active upload folder (lock fresh): ${fullPath}`);
                        continue;
                    }
                }
            }

            // Folder without DB entry and stale (no recent lock)
            const folderAgeSec = (now - stat.mtimeMs) / 1000;
            if (folderAgeSec > STALE_UPLOAD_TIMEOUT_SEC) {
                await remove(fullPath);
                logger.info(`[WORKER][INCOMPLETE UPLOAD DELETED] Folder: ${fullPath}`);
            }
        }
    } catch (err) {
        logger.error(`[WORKER][ERROR] in removeStaleUploadFolders: ${err.message}`);
    }
};



parentPort.on('message', (msg) => {
	if (msg === 'runCleanup') {
		cleanupExpiredFiles().then(() => logger.info("[WORKER] Cleanup finished"))
		.catch(err => logger.error("[WORKER] Cleanup failed" + err.message));
		// parentPort.postMessage('done');
	}
});