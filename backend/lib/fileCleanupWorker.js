import mongoose from 'mongoose';
import { parentPort } from 'worker_threads';
import fsExtra from 'fs-extra';
import File from '../models/File.model.js';
import User from '../models/user.model.js';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs/promises';
dotenv.config();

const { remove, pathExists } = fsExtra;
const MONGO_URI = process.env.MONGO_URI || 'your_fallback_mongodb_uri';
const UPLOAD_DIR = process.env.UPLOAD_DIR || path.resolve('uploads');

const cleanupExpiredFiles = async () => {
	console.log('[WORKER] Connecting to MongoDB...');

	try {
		
		await mongoose.connect(MONGO_URI);
		console.log('[WORKER] Connected to MongoDB');
		const now = new Date();
		const expiredFiles = await File.find({ expiresAt: { $lte: now } });
		console.log(`[WORKER] Found ${expiredFiles.length} expired files to delete.`);

		const deletedFileIds = new Set();
		const touchedFolderIds = new Set();

		for (const file of expiredFiles) {
			try {
				if (file.filePath && (await pathExists(file.filePath))) {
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
				if(file.fileType === 'folder') touchedFolderIds.add(file.fileId);
				// touchedFolderIds.add(file.fileId);
				deletedFileIds.add(String(file._id));
				await File.deleteOne({ _id: file._id });
				console.log(`[WORKER][DELETED] DB entry for file: ${file.filename || file._id}`);
			} catch (err) {
				console.error(`[WORKER][ERROR] Failed to delete file ${file.filename || file._id}:`, err);
			}
		}

		// Unconditionally delete full folder by fileId
		for (const folderId of touchedFolderIds) {
			const folderPath = path.join(UPLOAD_DIR, folderId);

			try {
				if (await pathExists(folderPath)) {
					await remove(folderPath); // This removes the entire folder recursively
					console.log(`[WORKER][FOLDER DELETED] Entire folder removed: ${folderPath}`);
				} else {
					console.warn(`[WORKER][SKIP] Folder already missing: ${folderPath}`);
				}
			} catch (err) {
				console.error(`[WORKER][ERROR] Failed to delete folder: ${folderPath}`, err);
			}
		}


		await removeOrphanedFolders(); // ✅ also clean folders without any DB reference
		await removeStaleUploadFolders();
		await mongoose.disconnect();
		console.log('[WORKER] Disconnected from MongoDB');
		parentPort.postMessage('done');
	} catch (err) {
		console.error('[WORKER][DB ERROR]', err);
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
				console.log(`[WORKER][ORPHAN DELETED] Folder: ${fullPath}`);
			}
		}
	}
};
const STALE_UPLOAD_TIMEOUT_SEC = 30;

const removeStaleUploadFolders = async () => {
	console.log("[WORKER] Running removeStaleUploadFolders...");

	try {
		const pathExisted = await pathExists(UPLOAD_DIR);
		console.log("Upload Dir: ", UPLOAD_DIR, pathExisted);
		if (!pathExisted) return;

		const dirs = await fs.readdir(UPLOAD_DIR);
		const now = Date.now();

		for (const dir of dirs) {
			const fullPath = path.join(UPLOAD_DIR, dir);
			const stat = await fs.lstat(fullPath);
			console.log("Checking Dir: ", fullPath);

			if (stat.isDirectory()) {
				const fileExists = await File.exists({ fileId: dir });

				if (!fileExists) {
					const ageInSeconds = (now - stat.mtimeMs) / 1000;

					if (ageInSeconds > STALE_UPLOAD_TIMEOUT_SEC) {
						await remove(fullPath);
						console.log(`[WORKER][INCOMPLETE UPLOAD DELETED] Folder: ${fullPath}`);
					}
				}
			}
		}
	} catch (err) {
		console.error("[WORKER][ERROR] in removeStaleUploadFolders:", err);
	}
};



parentPort.on('message', (msg) => {
	if (msg === 'runCleanup') {
		cleanupExpiredFiles()
		.then(() => console.log("[WORKER] Cleanup finished"))
		.catch(err => console.error("[WORKER] Cleanup failed", err));
		// parentPort.postMessage('done');
	}
});