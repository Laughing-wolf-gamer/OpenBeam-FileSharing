import "dotenv/config"
import redis from "../connectRed.js"
import fsExtra from "fs-extra"
import path from "path"
import fs from "fs"
import { pipeline } from "stream/promises"
import { createHash } from "crypto"
import logger from "../winston.utils.js"
import File from "../../models/File.model.js"
import { fillTemplate, getExpiresTime, getSettingsFull } from "../other.utils.js"
import bcrypt from "bcryptjs"
import { sendEmail } from "../email.controller.js"
export async function sendNotifications({
	emails,
	fileRecord
}) {
	if (!emails?.length){
		return;
	}
	logger.info(`Sending notifications to: ${emails.join(', ')} for file: ${fileRecord.filename}`)
	const{branding,emailTemplate} = await getSettingsFull();
	const{downloadNotificationEmail} = emailTemplate;
	const data = {
		filename: `${fileRecord.filename}`,
		link: `${process.env.CLIENT_URL}/download/${fileRecord.fileId}`,
		note: `${fileRecord.note}`,
		scheduledtime: fileRecord.expiresAt ? `${new Date(fileRecord.expiresAt).toLocaleString()}` : 'Scheduled Time',
		copyright: `${branding.copyright}`,
	};
	const jobs = emails.map(
		email =>
			sendEmail(
				email,
				`File Uploaded: ${fileRecord.filename}`,
				"",
				fillTemplate(
					downloadNotificationEmail,
					data
				)
			)
	)

	await Promise.allSettled(jobs)
}
export async function createFileRecord({
	payload,
	finalFilePath,
	finalFilename,
	contentHash,
	actualSize,
	payloaduserId,
	userId
}) {
	const expiresAt =
		getExpiresTime(
			payload.expiresAt
		).toISOString()

	const hashedPassword =
		payload.password
			? await bcrypt.hash(
					payload.password,
					10
			  )
			: ""

	const fileRecordPayload = {
		fileId: payload.fileId,
		uploadedBy: payload.uploadedBy || '',
		filename: finalFilename,
		filePath: finalFilePath,
		size: actualSize,
		originalSize:payload.size || actualSize,
		shareUrl: `${process.env.CLIENT_URL}/download/${payload.fileId}`,
		fileUrl: `${process.env.API_URL}/api/files/${path.basename(finalFilePath)}`,
		downloadCount: 0,
		encrypted: payload.encrypted ?? false,
		password: hashedPassword,
		userId: payload.dropzoneFile ? payloaduserId : userId ? userId : null,
		uniqueId: userId ? null : payload.uniqueId,
		note: payload.note || '',
		sendingEmail: payload.sendingEmail && payload.sendingEmail.length > 0 ? payload.sendingEmail : [],
		uploadedAt: payload.createdAt ? new Date(payload.createdAt) : new Date(),
		expiresAt: expiresAt ? new Date(expiresAt) : null,
		isLocked: payload.isLocked || false,
		unlockTime: payload.unlockTime || null,
		fileType: 'file',
		contentHash,
		deleteAfterDownload: payload.deleteAfterDownload,
		inactivityDays: payload.inactivityDays ?? null,
		autoExtend: payload.autoExtend,
		autoExtendThreshold: payload.autoExtendThreshold,
		autoExtendBy: payload.autoExtendBy,
		lastAccessAt: new Date(),
		deleteAfterFirstView: payload.deleteAfterFirstView,
		maxAccesses: payload.maxAccesses ?? null,
		requiredAccess: userId ? payload.requiredAccess || false : false,
		dropZoneProxyUserId: payload.dropZoneProxyUserId || null,
		dropzoneFile: payload.dropzoneFile || false,
	};
	const fileRecord = await File.create(fileRecordPayload);
	if(!payload?.willMergeZip && !payload?.dropzoneFile){
		const sendingEmails = payload?.sendingEmail?.length > 0 ? payload.sendingEmail : [payload.uploadedBy];
		sendNotifications({
			emails: sendingEmails,
			fileRecord,		
		})
	}
	return fileRecord;
}
export async function trackChunkUpload({ fileId, chunkNumber, totalChunks, filename, userId }) {
	// Add chunk number to Redis set
	await redis.sadd(`upload:${fileId}:chunks`, chunkNumber);

	// Update metadata in Redis hash
	const metaUpdates = {};
	if (totalChunks) metaUpdates.totalChunks = totalChunks;
	if (filename) metaUpdates.filename = filename;
	if (userId) metaUpdates.userId = userId;
	if (Object.keys(metaUpdates).length > 0) {
		await redis.hset(`upload:${fileId}:meta`, metaUpdates);
	}

	// Return the number of uploaded chunks and meta
	const uploadedChunks = await redis.scard(`upload:${fileId}:chunks`);
	const meta = await redis.hgetall(`upload:${fileId}:meta`);
	return { uploadedChunks, meta };
}
export async function updateRecentUploadsCache(userId, fileRecord, keyPrefix) {
	try {
		const key = `${keyPrefix}:${userId}`;
		logger.info(`Updating recent uploads cache for userId: ${userId} with file: ${fileRecord.filename}`);
		const cached = await redis.get(key);

		let files = [];
		if (cached) {
			files = JSON.parse(cached);
			files = files.filter(file => file.fileId !== fileRecord.fileId);
		}
		files.unshift(fileRecord);
		files = files.slice(0, 10);

		await redis.set(key, JSON.stringify(files), "EX", 3600);
		logger.info(`Redis set key: ${key}, value: ${JSON.stringify(files)}`);
	} catch (err) {
		logger.error("Redis cache error:", err);
	}
}
export async function updateMultipleFiles(userId,files,keyPrefix) {
	try {
		const key = `${keyPrefix}:${userId}`;
		logger.info(`Updating multiple files cache for userId: ${userId} with files: ${files.map(f => f.filename).join(', ')}`);
		const cached = await redis.get(key);
		let existingFiles = [];
		if (cached) {
			existingFiles = JSON.parse(cached);
			const existingFileIds = new Set(existingFiles.map(file => file.fileId));
			files.forEach(file => {
				if (!existingFileIds.has(file.fileId)) {
					existingFiles.unshift(file);
				}
			});
			existingFiles = existingFiles.slice(0, 10);
		} else {
			existingFiles = files.slice(0, 10);
		}
		await redis.set(key, JSON.stringify(existingFiles), "EX", 3600);
		logger.info(`Redis set key: ${key}, value: ${JSON.stringify(existingFiles)}`);
	} catch (error) {
		logger.error("Error updating multiple files:", error);
	}
}
export async function cleanupChunksSafe(
	chunkDir,
	lockPath
) {
	try {
		await fsExtra.rm(
			chunkDir,
			{
				recursive: true,
				force: true
			}
		)

		await fsExtra.remove(lockPath)
	} catch (err) {
		logger.error(
			"Cleanup failed:",
			err.message
		)
	}
}
export async function mergeChunksStream({
	chunkDir,
	chunkFiles,
	finalFilePath
}) {
	const hash = createHash("sha256")

	const writeStream = fs.createWriteStream(
		finalFilePath,
		{
			flags: "w",
			highWaterMark: 1024 * 1024
		}
	)

	for (const chunk of chunkFiles) {
		const chunkPath = path.join(chunkDir, chunk)

		const readStream = fs.createReadStream(
			chunkPath,
			{
				highWaterMark: 1024 * 1024
			}
		)

		readStream.on(
			"data",
			data => hash.update(data)
		)

		await pipeline(
			readStream,
			writeStream,
			{ end: false }
		)
	}

	await new Promise(resolve =>
		writeStream.end(resolve)
	)

	return hash.digest("hex")
}
export async function calculateExpectedSize(chunkDir, chunkFiles) {
	const stats = await Promise.all(
		chunkFiles.map(file =>
			fsExtra.stat(path.join(chunkDir, file))
		)
	)

	return stats.reduce(
		(sum, stat) => sum + stat.size,
		0
	)
}
export async function acquireMergeLock(fileId) {
	const lockKey = `merge_lock:${fileId}`

	const lock = await redis.set(
		lockKey,
		"1",
		"NX",
		"EX",
		600
	)

	if (!lock) {
		throw new Error("Merge already running")
	}

	return lockKey
}
