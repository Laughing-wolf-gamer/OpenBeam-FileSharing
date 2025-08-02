import mongoose from 'mongoose';
import { parentPort } from 'worker_threads';
import fsExtra from 'fs-extra';
import path from 'path';
import fs from 'fs/promises';

import File from '../models/File.model.js';
import User from '../models/user.model.js';
import logger from './winston.utils.js';
import 'dotenv/config';


const { remove, pathExists } = fsExtra;

const MONGO_URI = process.env.MONGO_URI;
const UPLOAD_DIR = process.env.UPLOAD_DIR || path.resolve('uploads');

const cleanupExpiredFiles = async () => {
	logger.info('[WORKER] Connecting to MongoDB...');

	try {
		
		await mongoose.connect(MONGO_URI);
		logger.info('[WORKER] Connected to MongoDB');
		const now = new Date();
		const expiredFiles = await File.find({ expiresAt: { $lte: now } });
		logger.info(`[WORKER] Found ${expiredFiles.length} expired files to delete.`);

		const deletedFileIds = new Set();
		const touchedFolderIds = new Set();

		for (const file of expiredFiles) {
			try {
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
				// touchedFolderIds.add(file.fileId);
				deletedFileIds.add(String(file._id));
				await File.deleteOne({ _id: file._id });
				logger.info(`[WORKER][DELETED] DB entry for file: ${file.filename || file._id}`);
			} catch (err) {
				logger.error(`[WORKER][ERROR] Failed to delete file ${file.filename || file._id}: ${err.message}`);
			}
		}

		// Unconditionally delete full folder by fileId
		for (const folderId of touchedFolderIds) {
			const folderPath = path.join(UPLOAD_DIR, folderId);

			try {
				if (await pathExists(folderPath)) {
					await remove(folderPath); // This removes the entire folder recursively
					logger.info(`[WORKER][FOLDER DELETED] Entire folder removed: ${folderPath}`);
				} else {
					logger.warn(`[WORKER][SKIP] Folder already missing: ${folderPath}`);
				}
			} catch (err) {
				logger.error(`[WORKER][ERROR] Failed to delete folder: ${folderPath}, Error: ${err.message}`);
			}
		}


		await removeOrphanedFolders();
		// await removeStaleUploadFolders();
		await maybeRemoveStaleUploadFolders();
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
const STALE_UPLOAD_TIMEOUT_SEC = 30; // still delete folders older than 30s
const CLEANUP_INTERVAL_MS = 24 * 60 * 60 * 1000; // 24 hours
const shouldRunCleanup = async () => {
	try {
		const content = await fs.readFile(LAST_RUN_FILE, "utf-8");
		const lastRun = Number(content);
		return Date.now() - lastRun > CLEANUP_INTERVAL_MS;
	} catch {
		return true; // file missing or unreadable = proceed
	}
};

const updateLastRun = async () => {
	await fs.writeFile(LAST_RUN_FILE, Date.now().toString());
};

export const maybeRemoveStaleUploadFolders = async () => {
	if (await shouldRunCleanup()) {
		await removeStaleUploadFolders();
		await updateLastRun();
	} else {
		logger.info("[WORKER] Cleanup skipped (already run in last 24h)");
	}
};

const removeStaleUploadFolders = async () => {
	logger.info("[WORKER] Running removeStaleUploadFolders...");

	try {
		const pathExisted = await pathExists(UPLOAD_DIR);
		logger.info(`Upload Dir: ${UPLOAD_DIR}, exists: ${pathExisted}`);
		if (!pathExisted) return;

		const dirs = await fs.readdir(UPLOAD_DIR);
		const now = Date.now();

		for (const dir of dirs) {
			const fullPath = path.join(UPLOAD_DIR, dir);
			const stat = await fs.lstat(fullPath);
			logger.info(`Checking Dir: ${fullPath}`);

			if (stat.isDirectory()) {
				const fileExists = await File.exists({ fileId: dir });

				if (!fileExists) {
					const ageInSeconds = (now - stat.mtimeMs) / 1000;

					if (ageInSeconds > STALE_UPLOAD_TIMEOUT_SEC) {
						await remove(fullPath);
						logger.info(`[WORKER][INCOMPLETE UPLOAD DELETED] Folder: ${fullPath}`);
					}
				}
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