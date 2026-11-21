import fsExtra from 'fs-extra';
import fs from 'fs';
import path from 'path';
import bcrypt from "bcryptjs"
import archiver from 'archiver';
import { recordUploadMerge } from '../models/uploadAttempt.model.js';
import File from '../models/File.model.js';
import User from '../models/user.model.js';
import { sendEmail } from '../lib/email.controller.js';
import { hashFileStream } from '../lib/crypto.utils.js';
import { createHash } from 'node:crypto';
import logger from '../lib/winston.utils.js';
import { buildTree, fillTemplate, generateId, getExpiresTime, getSettingsFull, sanitizeFilename, sanitizePath } from '../lib/other.utils.js';
import redis from '../lib/connectRed.js';
import { mergeQueue } from '../lib/mergeQueue.js';
import { UPLOAD_DIR } from '../middleware/uploader.middleware.js';
import { acquireMergeLock, calculateExpectedSize, cleanupChunksSafe, createFileRecord, mergeChunksStream, rewardReferralForFirstUpload, sendNotifications, trackChunkUpload, updateMultipleFiles, updateRecentUploadsCache } from '../lib/Merge-Helpers/mergeChunksController.js';
import { tryCatch } from 'bullmq';
import { deleteManyFilesAndCleanup, deleteOneFileAndCleanup } from '../lib/fileDeletion.service.js';
import mime from 'mime-types';
import {
	SUBSCRIPTION_FEATURES,
	getEntitlementSnapshotForUser,
	hasEntitlement,
} from '../lib/subscriptionEntitlements.js';

const { ensureDir, readdir, createWriteStream, remove, pathExists } = fsExtra;
const ACTIVE_UPLOAD_MARKER = path.join(UPLOAD_DIR, '.uploads-active');

const cleanupChunks = async (fileId) => {
    const chunkDir = path.join(UPLOAD_DIR, fileId);
    try {
        const exists = await fsExtra.pathExists(chunkDir);
        if (exists) {
            await fsExtra.remove(chunkDir);
            logger.info(`Cleaned up chunks for fileId: ${fileId}`);
        }
    } catch (err) {
        logger.error(`Failed to cleanup chunks for fileId: ${fileId}: Error: ${err.message}`);
        throw new Error('Cleanup failed');
    }
};

const touchLockFile = async (rootId) => {
	try {
		const lockDir = path.join(UPLOAD_DIR, rootId);
		await fsExtra.ensureDir(lockDir);
		const lockPath = path.join(lockDir, '.upload.lock');
		await fs.promises.writeFile(lockPath, '', { flag: 'a' });
	} catch (e) {
		logger.error(`Failed to touch lock for ${rootId}: ${e.message}`);
	}
};

const touchActiveMarker = async () => {
	try {
		await fsExtra.writeFile(ACTIVE_UPLOAD_MARKER, Date.now().toString(), { flag: 'w' });
	} catch (e) {
		logger.warn('Failed touching ACTIVE_UPLOAD_MARKER: ' + e.message);
	}
};

const clearActiveMarkerIfNoLocks = async () => {
	try {
		const entries = await fs.promises.readdir(UPLOAD_DIR, { withFileTypes: true });
		for (const e of entries) {
			if (e.isDirectory()) {
				const lockPath = path.join(UPLOAD_DIR, e.name, '.upload.lock');
				if (await fsExtra.pathExists(lockPath)) {
					return;
				}
			}
		}
		if (await fsExtra.pathExists(ACTIVE_UPLOAD_MARKER)) {
			await fsExtra.remove(ACTIVE_UPLOAD_MARKER);
			logger.info('ACTIVE_UPLOAD_MARKER cleared (no active locks)');
		}
	} catch (e) {
		logger.warn('Failed clearing ACTIVE_UPLOAD_MARKER: ' + e.message);
	}
};

// === uploadChunk ===
/* export const uploadChunk = async (req, res) => {
	const { settings } = await getSettingsFull();
    if (settings?.maintainanceMode?.isInMaintainance) {
        return res.status(503).json({ message: 'Uploads are disabled during maintenance.' });
    }
	const fileId = req.headers['file-id'];
	const chunkNumber = req.headers['chunk-number'];
	const totalChunks = req.headers['total-chunks'];
	const canceled = req.headers['x-cancel'] === 'true';
	const headerChunkSize = req.headers['x-chunk-size'] ? Number(req.headers['x-chunk-size']) : null;

	if (!fileId || chunkNumber == null) {
		return res.status(400).json({ message: 'Missing file-id or chunk-number' });
	}

	const chunkDir = path.join(UPLOAD_DIR, fileId);

	if (canceled) {
		await cleanupChunks(fileId);
		return res.sendStatus(200);
	}

	await ensureDir(chunkDir);
	await touchLockFile(fileId);
	await touchActiveMarker();

	const outPath = path.join(chunkDir, String(chunkNumber));

	try {
		const incoming = req.files?.chunk;

		if (!incoming || !incoming.path) {
			return res.status(400).json({ message: 'No chunk data received' });
		}

		await fsExtra.move(incoming.path, outPath, { overwrite: true });

		if (headerChunkSize !== null) {
			const st = await fsExtra.stat(outPath);
			if (st.size !== headerChunkSize) {
				await fsExtra.remove(outPath).catch(() => {});
				return res.status(400).json({
					message: `Chunk size mismatch at ${chunkNumber}: got=${st.size}, expected=${headerChunkSize}`,
				});
			}
		}
		await redis.sadd(`upload:${fileId}:chunks`, chunkNumber);
		const metaUpdates = {};
		if (totalChunks) metaUpdates.totalChunks = totalChunks;
		if (req.headers['x-filename']) metaUpdates.filename = req.headers['x-filename'];
		if (req.user?.id) metaUpdates.userId = req.user.id;
		await redis.hset(`upload:${fileId}:meta`, metaUpdates);

		const uploadedChunks = await redis.scard(`upload:${fileId}:chunks`);
		if(uploadedChunks <= 0){
			return res.status(200).json({ uploadedChunks: [], meta: null });
		}
		if (uploadedChunks === Number(totalChunks)) {
			const meta = await redis.hgetall(`upload:${fileId}:meta`);
			await mergeQueue.add('merge', { fileId, meta });
		}
		return res.sendStatus(200);

	} catch (e) {
		logger.error(`Failed to save chunk ${chunkNumber} for fileId ${fileId}: ${e.message}`);
		return res.status(500).json({ message: 'Failed to save chunk', error: e.message });
	}
}; */
/* export const uploadChunk = async (req, res) => {
	try {
		const { settings } = await getSettingsFull();

		if (settings?.maintainanceMode?.isInMaintainance) {
			return res.status(503).json({
				message: 'Uploads are disabled during maintenance.'
			});
		}

		const fileId = req.headers['file-id'];
		const chunkNumber = Number(req.headers['chunk-number']);
		const totalChunks = Number(req.headers['total-chunks']);
		const canceled = req.headers['x-cancel'] === 'true';

		const headerChunkSize =
			req.headers['x-chunk-size']
				? Number(req.headers['x-chunk-size'])
				: null;

		if (!fileId || Number.isNaN(chunkNumber)) {
			return res.status(400).json({
				message: 'Missing file-id or chunk-number'
			});
		}

		const chunkDir = path.join(UPLOAD_DIR, fileId);

		if (canceled) {
			await cleanupChunks(fileId);
			return res.sendStatus(200);
		}

		await ensureDir(chunkDir);
		await touchLockFile(fileId);
		await touchActiveMarker();

		const outPath = path.join(chunkDir, String(chunkNumber));

		const incoming = req.files?.chunk;

		if (!incoming?.path) {
			return res.status(400).json({
				message: 'No chunk data received'
			});
		}

		// Fast atomic move
		await fsExtra.move(incoming.path, outPath, {
			overwrite: true
		});

		// Validate chunk size
		if (headerChunkSize !== null) {
			const st = await fsExtra.stat(outPath);

			if (st.size !== headerChunkSize) {
				await fsExtra.remove(outPath).catch(() => {});

				return res.status(400).json({
					message:
						`Chunk size mismatch at ${chunkNumber}: ` +
						`got=${st.size}, expected=${headerChunkSize}`
				});
			}
		}

		const chunksKey = `upload:${fileId}:chunks`;
		const metaKey = `upload:${fileId}:meta`;
		const counterKey = `upload:${fileId}:count`;
		const mergeFlagKey = `upload:${fileId}:merge_started`;

		const pipeline = redis.multi();

		// Track chunk
		pipeline.sadd(chunksKey, chunkNumber);

		// Fast counter
		pipeline.incr(counterKey);

		// Metadata updates
		if (totalChunks) {
			pipeline.hset(metaKey, 'totalChunks', totalChunks);
		}

		if (req.headers['x-filename']) {
			pipeline.hset(
				metaKey,
				'filename',
				req.headers['x-filename']
			);
		}

		if (req.user?.id) {
			pipeline.hset(
				metaKey,
				'userId',
				req.user.id
			);
		}

		const results = await pipeline.exec();

		const uploadedChunks =
			results[1][1]; // result of INCR


		if (
			totalChunks &&
			uploadedChunks === totalChunks
		) {
			const mergeStarted =
				await redis.setnx(
					mergeFlagKey,
					1
				);

			if (mergeStarted) {
				const meta =
					await redis.hgetall(metaKey);

				await mergeQueue.add(
					'merge',
					{
						fileId,
						meta
					},
					{
						removeOnComplete: true
					}
				);
			}
		}

		return res.sendStatus(200);

	} catch (e) {
		logger.error(
			`Failed to save chunk: ${e.message}`
		);

		return res.status(500).json({
			message: 'Failed to save chunk',
			error: e.message
		});
	}
}; */

/* export const mergeChunks = async (req, res) => {
	const { settings } = await getSettingsFull();
    if (settings?.maintainanceMode?.isInMaintainance) {
        return res.status(503).json({ message: 'Uploads are disabled during maintenance.' });
    }
	
	const { 
		fileId, 
		filename, 
		size, 
		userId:payloadUserid,
		uniqueId, 
		encrypted, 
		requiredAccess, 
		sendingEmail, 
		canceled,
		dropzoneFile,
		dropZoneProxyUserId,
		deleteAfterDownload = false,
		inactivityDays = null,
		autoExtend = false,
		autoExtendThreshold = 5,
		autoExtendBy = '1d',
		maxAccesses = null,
		willMergeZip = false,
	} = req.body || {};
	let userId = req.user?.id == undefined ? payloadUserid : req.user?.id;
	logger.info(`Received merge request from userId: ${userId}`);
	
	const chunkDir = path.join(UPLOAD_DIR, fileId);
	const lockPath = path.join(UPLOAD_DIR, fileId, '.upload.lock');
	if (global.__activeMerges == null) global.__activeMerges = new Set();
	if (global.__activeMerges.has(fileId)) {
		return res.status(409).json({ success:false, message: 'Merge already running' });
	}
	global.__activeMerges.add(fileId);

	if (canceled) {
		await cleanupChunks(fileId);
		global.__activeMerges.delete(fileId);
		return res.status(200).json({ fileUrl: '', fileId: '' });
	}

	// Sanitize the filename before saving, and insert Date.now() before the extension
	const ext = path.extname(filename);
	const base = path.basename(filename, ext);
	const sanitizedBaseName = sanitizeFilename(base);
	const finalFilename = `${sanitizedBaseName}-${Date.now()}${ext}`;
	const finalFilePath = path.join(UPLOAD_DIR, finalFilename);
	const chunkFiles = (await readdir(chunkDir)).sort((a, b) => Number(a) - Number(b));

	let expectedSize = 0;
	for (const cf of chunkFiles) {
		const st = await fsExtra.stat(path.join(chunkDir, cf));
		expectedSize += st.size;
	}
	const writeStream = createWriteStream(finalFilePath);
	writeStream.setMaxListeners(0);
	const hash = createHash('sha256')

	let mergeError = null;
	try {
		for (const chunk of chunkFiles) {
			const chunkPath = path.join(chunkDir, chunk);
			await new Promise((resolve, reject) => {
				const readStream = fs.createReadStream(chunkPath);
				readStream.on('error', (err) => { mergeError = err; reject(err); });
				readStream.on('data', (d) => hash.update(d));
				readStream.on('end', resolve);
				readStream.pipe(writeStream, { end: false });
			});
			if (mergeError) break;
		}
		await new Promise((resolve, reject) => {
			writeStream.on('error', (err) => { mergeError = err; reject(err); });
			writeStream.end(resolve);
		});
	} catch (e) {
		writeStream.destroy();
		global.__activeMerges.delete(fileId);
		return res.status(500).json({ message: 'Merge failed', error: e.message });
	}
	if (mergeError) {
		writeStream.destroy();
		global.__activeMerges.delete(fileId);
		return res.status(500).json({ message: 'Merge failed', error: mergeError.message });
	}

	// Stat actual size and compare
	let actualSize = 0;
	try {
		const st = await fsExtra.stat(finalFilePath);
		actualSize = st.size;
		if (actualSize !== expectedSize) {
			logger.warn(`Size mismatch after merge: expected=${expectedSize} actual=${actualSize} reported=${size} file=${finalFilename}`);
		}
	} catch (e) {
		logger.error('Failed to stat merged file: ' + e.message);
	}

	// Cleanup chunks dir
	await remove(chunkDir);
	try { await fsExtra.remove(lockPath); } catch (error) {logger.error('Failed to remove lock file: ' + error.message); }
	await clearActiveMarkerIfNoLocks();
	global.__activeMerges.delete(fileId);

	let contentHash;
	try { contentHash = hash.digest('hex'); } catch (err) { logger.error('Failed to finalize hash: ' + err.message); }

	const originalSize = Number(req.body.size) || actualSize;

  const expiresAt = getExpiresTime(req.body.expiresAt).toISOString();
  const hashedPassword = req.body.password ? bcrypt.hashSync(req.body.password, bcrypt.genSaltSync(10)): '';

	const fileRecordPayload = {
		fileId,
		uploadedBy: req.body.uploadedBy || '',
		filename: finalFilename,
		filePath: finalFilePath,
		size: actualSize,
		originalSize,
		shareUrl: `${process.env.CLIENT_URL}/download/${fileId}`,
		fileUrl: `${process.env.API_URL}/api/files/${path.basename(finalFilePath)}`,
		downloadCount: 0,
		encrypted: encrypted ?? false,
		password: hashedPassword,
		userId: dropzoneFile ? payloadUserid : userId,
		uniqueId: userId ? null : uniqueId,
		note: req.body.note || '',
		sendingEmail: sendingEmail && sendingEmail.length > 0 ? sendingEmail : [],
		uploadedAt: req.body.createdAt ? new Date(req.body.createdAt) : new Date(),
		expiresAt: expiresAt ? new Date(expiresAt) : null,
		isLocked: req.body.isLocked || false,
		unlockTime: req.body.unlockTime || null,
		fileType: 'file',
		contentHash,
		deleteAfterDownload,
		inactivityDays: inactivityDays ?? null,
		autoExtend,
		autoExtendThreshold,
		autoExtendBy,
		lastAccessAt: new Date(),
		maxAccesses: maxAccesses ?? null,
		requiredAccess: userId ? requiredAccess || false : false,
		dropZoneProxyUserId: dropZoneProxyUserId || null,
		dropzoneFile: dropzoneFile || false,
			workspaceId: req.body.workspaceId || null,
			workspaceSectionId: req.body.workspaceSectionId || null,
			workspacePinned: Boolean(req.body.workspacePinned),
			workspaceReviewStatus: req.body.workspaceReviewStatus || 'needs-review',
			workspaceOrderIndex: Number.isFinite(Number(req.body.workspaceOrderIndex)) ? Number(req.body.workspaceOrderIndex) : 0,
	};
	const fileRecord = await File.create(fileRecordPayload);
	if(dropzoneFile){
		const keybase = `drop_zone_recent:${payloadUserid}`;
		const cached = await redis.get(keybase);
		if (cached) {
			let parsed = JSON.parse(cached);
			parsed = parsed.filter(file => file._id !== fileRecord._id);
			parsed.unshift(fileRecord);
			parsed = parsed.slice(0, 10);
			await redis.set(keybase, JSON.stringify(parsed), 'EX', 60 * 60);
		}else{
			await redis.set(keybase, JSON.stringify([fileRecord]), 'EX', 60 * 60);
		}
	}
	if (!willMergeZip) {
		try {
			const keyBase = `recent_uploads:${userId}`;
			const cached = await redis.get(keyBase);

			if (cached) {
				let parsed = JSON.parse(cached);

				parsed = parsed.filter(file => file._id !== fileRecord._id);

				parsed.unshift(fileRecord);

				parsed = parsed.slice(0, 10);

				await redis.set(keyBase, JSON.stringify(parsed), 'EX', 60 * 60);
			}else{
				await redis.set(keyBase, JSON.stringify([fileRecord]), 'EX', 60 * 60);
			}
		} catch (err) {
			logger.error('Failed to update recent uploads cache:', err);
		}
	}
	if (!willMergeZip && req.body.uploadedBy) {
		const { branding, emailTemplate } = await getSettingsFull();
		const { downloadNotificationEmail } = emailTemplate;
		try {
			const data = {
				filename: `${fileRecord.filename}`,
				link: `${process.env.CLIENT_URL}/download/${fileId}`,
				note: `${fileRecord.note}`,
				scheduledtime: fileRecordPayload.expiresAt ? `${new Date(fileRecordPayload.expiresAt).toLocaleString()}` : 'Scheduled Time',
				copyright: `${branding.copyright}`,
			};
			const template = fillTemplate(downloadNotificationEmail, data);
			sendEmail(req.body.uploadedBy, 'Your file is ready', '', template);
		} catch (err) {
			logger.error('Error sending email:' + err.message);
		}
	}
	if (!willMergeZip && sendingEmail) {
		const { branding, emailTemplate } = await getSettingsFull();
		const { downloadNotificationEmail } = emailTemplate;
		const sendingEmailPromise = sendingEmail.map(async (email) => {
			try {
				const data = {
					filename: `${fileRecord.filename}`,
					link: `${process.env.CLIENT_URL}/download/${fileId}`,
					note: `${fileRecord.note}`,
					scheduledtime: fileRecordPayload.expiresAt ? `${new Date(fileRecordPayload.expiresAt).toLocaleString()}` : 'Scheduled Time',
					copyright: `${branding.copyright}`,
				};
				const template = fillTemplate(downloadNotificationEmail, data);
				sendEmail(email, `${req.body.uploadedBy} has Shared a file with You`, '', template);
			} catch (err) {
				logger.error('Error sending email:' + err.message);
			}
		});
		Promise.all(sendingEmailPromise);
	}
	
	return res.status(200).json({
		fileUrl: fileRecord.fileUrl,
		fileId: fileRecord.fileId,
		filePath: finalFilePath,
		downloadUrl: fileRecord.shareUrl,
	});
}; */


export const uploadChunk = async (req, res) => {
	try {
		const fileId = req.headers['file-id'];
		const chunkNumber = req.headers['chunk-number'];
		const totalChunks = req.headers['total-chunks'];
		const canceled = req.headers['x-cancel'] === 'true';
		const headerChunkSize = req.headers['x-chunk-size'] ? Number(req.headers['x-chunk-size']) : null;

		if (!fileId || chunkNumber == null) {
		return res.status(400).json({ message: 'Missing file-id or chunk-number' });
		}

		const chunkDir = path.join(UPLOAD_DIR, fileId);

		if (canceled) {
			await cleanupChunks(fileId);
			return res.sendStatus(200);
		}

		await ensureDir(chunkDir);
		await touchLockFile(fileId);
		await touchActiveMarker();

		const outPath = path.join(chunkDir, String(chunkNumber));

		const incoming = req.files?.chunk;
		if (!incoming || !incoming.path) {
		return res.status(400).json({ message: 'No chunk data received' });
		}

		await fsExtra.move(incoming.path, outPath, { overwrite: true });

		if (headerChunkSize !== null) {
			const st = await fsExtra.stat(outPath);
			if (st.size !== headerChunkSize) {
				await fsExtra.remove(outPath).catch(() => {});
				return res.status(400).json({
					message: `Chunk size mismatch at ${chunkNumber}: got=${st.size}, expected=${headerChunkSize}`,
				});
			}
		}

		const { uploadedChunks, meta } = await trackChunkUpload({
			fileId,
			chunkNumber,
			totalChunks,
			filename: req.headers['x-filename'],
			userId: req.user?.id
		});

		if (uploadedChunks === Number(totalChunks)) {
		}

		return res.sendStatus(200);

	} catch (e) {
		logger.error(`Failed to save chunk: `, e);
		return res.status(500).json({ message: 'Failed to save chunk', error: e.message });
	}
};

export const uploadReplaceChunk = async (req, res) => {
	try {
		const replaceSessionId = req.headers['file-id'];
		const chunkNumber = req.headers['chunk-number'];
		const totalChunks = req.headers['total-chunks'];
		const canceled = req.headers['x-cancel'] === 'true';
		const headerChunkSize = req.headers['x-chunk-size'] ? Number(req.headers['x-chunk-size']) : null;

		if (!replaceSessionId || chunkNumber == null) {
			return res.status(400).json({ message: 'Missing replacement session id or chunk number' });
		}

		const chunkDir = path.join(UPLOAD_DIR, replaceSessionId);

		if (canceled) {
			await cleanupChunks(replaceSessionId);
			return res.sendStatus(200);
		}

		await ensureDir(chunkDir);
		await touchLockFile(replaceSessionId);
		await touchActiveMarker();

		const outPath = path.join(chunkDir, String(chunkNumber));
		const incoming = req.files?.chunk;
		if (!incoming || !incoming.path) {
			return res.status(400).json({ message: 'No replacement chunk data received' });
		}

		await fsExtra.move(incoming.path, outPath, { overwrite: true });

		if (headerChunkSize !== null) {
			const st = await fsExtra.stat(outPath);
			if (st.size !== headerChunkSize) {
				await fsExtra.remove(outPath).catch(() => {});
				return res.status(400).json({
					message: `Chunk size mismatch at ${chunkNumber}: got=${st.size}, expected=${headerChunkSize}`,
				});
			}
		}

		await trackChunkUpload({
			fileId: replaceSessionId,
			chunkNumber,
			totalChunks,
			filename: req.headers['x-filename'],
			userId: req.user?.id,
		});

		return res.sendStatus(200);
	} catch (e) {
		logger.error('Failed to save replacement chunk: ', e);
		return res.status(500).json({ message: 'Failed to save replacement chunk', error: e.message });
	}
};

export const mergeReplaceChunks = async (req, res) => {
	const { targetFileId, replaceSessionId, filename } = req.body || {};
	const userId = req.user?.id;

	if (!userId) {
		return res.status(401).json({ success: false, message: 'Unauthorized' });
	}
	if (!targetFileId || !replaceSessionId || !filename) {
		return res.status(400).json({ success: false, message: 'targetFileId, replaceSessionId and filename are required' });
	}

	let lockKey;
	let finalFilePath = null;
	try {
		const user = await User.findById(userId).select('role hasActiveSubscription priceId').lean();
		if (!user) {
			return res.status(404).json({ success: false, message: 'User not found' });
		}
		const entitlementSnapshot = await getEntitlementSnapshotForUser(user);
		if (!hasEntitlement(entitlementSnapshot, SUBSCRIPTION_FEATURES.FILE_REPLACE_KEEP_LINK)) {
			return res.status(403).json({
				success: false,
				code: 'PREMIUM_FEATURE_REQUIRED',
				feature: SUBSCRIPTION_FEATURES.FILE_REPLACE_KEEP_LINK,
				message: 'Replace file without changing link requires premium subscription.',
			});
		}

		const existing = await File.findOne({
			fileId: targetFileId,
			userId,
			fileType: { $ne: 'folder' },
			dropzoneFile: { $ne: true },
		});
		if (!existing) {
			return res.status(404).json({ success: false, message: 'File not found' });
		}
		if (existing.encrypted) {
			return res.status(400).json({ success: false, message: 'Encrypted files are not supported for chunk-replace' });
		}

		const chunkDir = path.join(UPLOAD_DIR, replaceSessionId);
		const lockPath = path.join(chunkDir, '.upload.lock');
		lockKey = await acquireMergeLock(replaceSessionId);

		const ext = path.extname(filename);
		const base = path.basename(filename, ext);
		const sanitizedName = sanitizeFilename(base);
		const finalFilename = `${sanitizedName}-${Date.now()}${ext}`;
		finalFilePath = path.join(UPLOAD_DIR, finalFilename);

		const chunkFiles = (await readdir(chunkDir))
			.filter((name) => /^\d+$/.test(String(name)))
			.sort((a, b) => Number(a) - Number(b));

		if (chunkFiles.length === 0) {
			return res.status(400).json({ success: false, message: 'No chunks found to merge' });
		}

		await calculateExpectedSize(chunkDir, chunkFiles);
		const contentHash = await mergeChunksStream({ chunkDir, chunkFiles, finalFilePath });
		const mergedStat = await fsExtra.stat(finalFilePath);

		await cleanupChunksSafe(chunkDir, lockPath);
		await Promise.allSettled([
			redis.del(`upload:${replaceSessionId}:chunks`),
			redis.del(`upload:${replaceSessionId}:meta`),
			redis.del(`upload:${replaceSessionId}:count`),
			redis.del(`upload:${replaceSessionId}:merge_started`),
			clearActiveMarkerIfNoLocks(),
		]);

		const oldFilePath = existing.filePath;
		existing.filename = finalFilename;
		existing.filePath = finalFilePath;
		existing.fileUrl = `${process.env.API_URL}/api/files/${path.basename(finalFilePath)}`;
		existing.size = mergedStat.size;
		existing.contentHash = contentHash;
		existing.lastAccessAt = new Date();

		await existing.save();

		if (oldFilePath && oldFilePath !== finalFilePath && await fsExtra.pathExists(oldFilePath)) {
			await fsExtra.remove(oldFilePath);
		}

		await Promise.allSettled([
			redis.del(`recent_uploads:${userId}`),
			redis.del(`user_share_files:${userId}`),
		]);

		return res.status(200).json({
			success: true,
			message: 'File replaced successfully without changing link',
			fileId: existing.fileId,
			fileUrl: existing.fileUrl,
			downloadUrl: existing.shareUrl,
			file: existing,
		});
	} catch (err) {
		logger.error('mergeReplaceChunks error:', err);
		if (finalFilePath && await fsExtra.pathExists(finalFilePath)) {
			await fsExtra.remove(finalFilePath).catch(() => {});
		}
		return res.status(500).json({ success: false, message: 'Replacement merge failed' });
	} finally {
		if (lockKey) await redis.del(lockKey);
	}
};


export const mergeChunks = async (
	req,
	res
) => {
	const { fileId, filename,payloadUserid } = req.body
	const chunkDir =
		path.join(
			UPLOAD_DIR,
			fileId
		)

	const lockPath =
		path.join(
			chunkDir,
			".upload.lock"
		)

	let lockKey

	try {
		lockKey =
			await acquireMergeLock(
				fileId
			)


		const ext2 = path.extname(filename);
		const base2 = path.basename(filename, ext2);
		const sanitizedName = sanitizeFilename(base2);
		const finalFilename = `${sanitizedName}-${Date.now()}${ext2}`;
		const finalFilePath = path.join(UPLOAD_DIR, finalFilename);

		const chunkFiles =
			(
				await readdir(
					chunkDir
				)
			)
				.filter((name) => /^\d+$/.test(String(name)))
				.sort((a, b) => Number(a) - Number(b));

		if (chunkFiles.length === 0) {
			return res.status(400).json({
				message: 'No chunks found to merge',
			});
		}

		const expectedSize =
			await calculateExpectedSize(
				chunkDir,
				chunkFiles
			)

		const contentHash =
			await mergeChunksStream({
				chunkDir,
				chunkFiles,
				finalFilePath
			})

		const stat =
			await fsExtra.stat(
				finalFilePath
			)

		let actualSize = 0;
		try {
			const st = await fsExtra.stat(finalFilePath);
			actualSize = st.size;
			if (actualSize !== expectedSize) {
				const reportedSize = Number(req.body?.size);
				logger.warn(
					`Size mismatch after merge: expected=${expectedSize} actual=${actualSize}` +
					`${Number.isFinite(reportedSize) ? ` reported=${reportedSize}` : ''}` +
					` file=${finalFilename} fileId=${fileId}`
				);
			}
		} catch (e) {
			logger.error('Failed to stat merged file: ' + e.message);
		}

		await cleanupChunksSafe(
			chunkDir,
			lockPath
		)
		const promises = [
			redis.del(`upload:${fileId}:chunks`),
			redis.del(`upload:${fileId}:meta`),
			redis.del(`upload:${fileId}:count`),
			redis.del(`upload:${fileId}:merge_started`),
			clearActiveMarkerIfNoLocks()
		]
		await Promise.allSettled(promises);
		let userId = req.user?.id == undefined ? payloadUserid : req.user?.id;
		logger.info(`Merge completed for fileId: ${fileId}, userId: ${userId}, finalFilename: ${finalFilename}`);
		const fileRecord = await createFileRecord({
			payload: req.body,
			finalFilePath,
			finalFilename,
			contentHash,
			actualSize,
			payloaduserId: req.body.userId,
			userId: userId
		})
		try {
			await rewardReferralForFirstUpload(req.user?.id, fileRecord);
		} catch (rewardError) {
			logger.error(`Failed to process referral reward for user ${req.user?.id}: ${rewardError.message}`);
		}
		const willMergeZip = req.body?.willMergeZip || false;
		if(!willMergeZip){
			await updateRecentUploadsCache(
				userId ? userId : fileRecord.uniqueId,
				fileRecord,
				fileRecord.dropzoneFile ? "drop_zone_recent" : "recent_uploads"
			)
		}

		if (actualSize === expectedSize && actualSize === Number(req.body.size)) {
			await recordUploadMerge(req, 'file', fileRecord.fileId);
		}
		return res.status(200).json({
			fileUrl:
				fileRecord.fileUrl,
			fileId:
				fileRecord.fileId,
			downloadUrl:
				fileRecord.shareUrl,
		})
	} catch (err) {
		logger.error(
			"Merge error:",
			err
		)
		const status = err?.statusCode || err?.status || 500;
		if (status >= 500) {
			return res.status(500).json({ success: false, message: "Merge failed" });
		}
		return res.status(status).json({ success: false, message: err?.message || 'Request failed' });
	} finally {
		if (lockKey)
			await redis.del(lockKey)
	}
}

const cleanupFolderChunks = async (folderId) => {
	const parentDir = path.join(UPLOAD_DIR, folderId);
	const removeChunkDirsRecursively = async (dirPath) => {
		if (!(await fsExtra.pathExists(dirPath))) return;

		const entries = await fs.promises.readdir(dirPath, { withFileTypes: true });

		for (const entry of entries) {
			const fullPath = path.join(dirPath, entry.name);

			if (entry.isDirectory()) {
				if (entry.name.endsWith('_chunks')) {
					await fsExtra.remove(fullPath);
					logger.info(`Removed chunk folder: ${fullPath}`);
				} else {
					await removeChunkDirsRecursively(fullPath);
				}
			}
		}
	};

	try {
		await removeChunkDirsRecursively(parentDir);
		logger.info(`All chunk folders cleaned under: ${parentDir}`);
	} catch (err) {
		throw new Error(`Cleanup failed for folder: ${folderId}`);
	}
	try {
		if (await fsExtra.pathExists(ACTIVE_UPLOAD_MARKER)) {
			await fsExtra.remove(ACTIVE_UPLOAD_MARKER);
			logger.info('ACTIVE_UPLOAD_MARKER cleared (no active locks)');
		}
	} catch (error) {
		logger.warn('Failed clearing ACTIVE_UPLOAD_MARKER: ' + error.message);
	}
};

export const uploadFolderChunk = async (req, res) => {
    const fileId = req.headers['file-id'];
    const chunkNumber = req.headers['chunk-number'];
    const filePathHeader = req.headers['file-path'];
    const canceled = req.headers['x-cancel'] === 'true';
    const headerChunkSize = req.headers['x-chunk-size'] ? Number(req.headers['x-chunk-size']) : null;

    await touchLockFile(fileId);
    await touchActiveMarker();

    if (!fileId || !chunkNumber || !filePathHeader) {
        logger.warn(`Missing required headers: ${JSON.stringify({ fileId, chunkNumber, filePathHeader })}`);
        return res.status(400).json({ error: 'Missing required headers' });
    }

    const safePath = sanitizePath(filePathHeader);
    const chunkDir = path.join(UPLOAD_DIR, fileId, safePath + '_chunks');
    const outPath = path.join(chunkDir, String(chunkNumber));

    if (canceled) {
        await fsExtra.remove(path.join(UPLOAD_DIR, fileId));
        return res.sendStatus(200);
    }

    try {
        await fsExtra.ensureDir(chunkDir);
        const incoming = req.files?.chunk;
        if (!incoming || !incoming.path) {
            return res.status(400).json({ error: 'Missing chunk data' });
        }

        await fsExtra.move(incoming.path, outPath, { overwrite: true });

        if (headerChunkSize !== null) {
            const st = await fsExtra.stat(outPath);
            if (st.size !== headerChunkSize) {
                await fsExtra.remove(outPath).catch(() => {});
                return res.status(400).json({ error: `Chunk size mismatch at ${chunkNumber}: got=${st.size}, expected=${headerChunkSize}` });
            }
        }

        res.sendStatus(200);
    } catch (err) {
        logger.error(`Failed to save chunk: ${outPath}`);
        res.status(500).json({ error: 'Failed to save chunk' });
    }
};
export const mergeFolderChunks = async (req, res) => {
	const {
		folderId,
		files,
		userId: bodyUserId,
		uniqueId,
		
	} = req.body;
	const authedUserId = req.user?.id;
	const userId = authedUserId || bodyUserId || null;
	if (!folderId || !Array.isArray(files) || files.length === 0) {
		return res.status(400).json({ error: 'Invalid folder upload data' });
	}
	const fileSettings = files[0];
	const uploadedFiles = [];
	let verifiedFiles = 0;

	for (const file of files) {
		const {
			relativePath,
			originalName,
			size,
			createdAt,
			uploadedBy,
			expiresAt,
			isLocked,
			unlockTime,
			password,
			note,
			encrypted,
			requiredAccess,
			sendingEmail,
			deleteAfterDownload = false,
			inactivityDays = null,
			autoExtend = false,
			autoExtendThreshold = 5,
			autoExtendBy = '1d',
			maxAccesses = null
		} = file;

		const safeRelativePath = sanitizePath(relativePath);
		const chunkFolder = path.join(UPLOAD_DIR, folderId, safeRelativePath + '_chunks');
		const finalFilename = `${Date.now()}-${originalName}`;
		const finalFilePath = path.join(UPLOAD_DIR, folderId, safeRelativePath);

		if (!(await fsExtra.pathExists(chunkFolder))) {
			logger.warn(`Missing chunk folder: ${chunkFolder}`);
			continue;
		}

		await fsExtra.ensureDir(path.dirname(finalFilePath));

		const chunkFiles = (await fs.promises.readdir(chunkFolder)).sort((a, b) => Number(a) - Number(b));
		const writeStream = fsExtra.createWriteStream(finalFilePath);
		writeStream.setMaxListeners(0);
		try {
			for (const chunk of chunkFiles) {
				const chunkPath = path.join(chunkFolder, chunk);
				const data = await fs.promises.readFile(chunkPath);
				if (!writeStream.write(data)) {
					await new Promise(res => writeStream.once('drain', res));
				}
			}
			await new Promise((resolve, reject) => {
				writeStream.on('error', reject);
				writeStream.end(resolve);
			});
		} catch (e) {
			writeStream.destroy();
			throw e;
		}

		let actualSize = 0;
		try {
			const stat = await fs.promises.stat(finalFilePath);
			actualSize = stat.size;
			if (actualSize === Number(size)) verifiedFiles++;
			if (size && size !== actualSize) {
				logger.warn(`Size mismatch (folder file): reported=${size} actual=${actualSize} path=${finalFilePath}`);
			}
		} catch (e) {
			logger.error('Failed to stat merged folder file: ' + e.message);
		}

		const payload = {
			fileId: folderId,
			uploadedBy,
			uniqueId,
			size: actualSize,
			note: note || '',
			sendingEmail: sendingEmail?.length > 0 ? sendingEmail : [],
			createdAt,
			expiresAt: expiresAt || '30m',
			encrypted: !!encrypted,
			password: password || '',
			isLocked: !!isLocked,
			unlockTime: unlockTime || null,
			deleteAfterDownload,
			inactivityDays: inactivityDays ?? null,
			autoExtend,
			autoExtendThreshold,
			autoExtendBy,
			maxAccesses: maxAccesses ?? null,
			requiredAccess: requiredAccess || false,
			fileType: 'folder',
			folderPath: safeRelativePath,
			scope: 'folder',
		};

		const savedFile = await createFileRecord({
			payload,
			finalFilePath,
			finalFilename,
			contentHash: null,
			actualSize,
			payloaduserId: userId,
			userId,
		});

		uploadedFiles.push(savedFile);
	}
	await cleanupFolderChunks(folderId);
	if (userId) {
		try {
			await redis.del(`user_folders:${userId}`);
			logger.info(`Cache invalidated for user_folders:${userId}`);
		} catch (err) {
			logger.warn(`Failed to invalidate folder cache: ${err.message}`);
		}
	}

	if (verifiedFiles === files.length) await recordUploadMerge(req, 'folder', folderId, verifiedFiles);
	res.status(200).json({
		folderId,
		downloadUrl: `${process.env.CLIENT_URL}/download/${folderId}`,
		fileCount: uploadedFiles.length,
	});
};




export const mergeFilesIntoZipUniqueId = async (req, res) => {
	try {
		const{
			uniqueId
		} = req.query;
		if(!uniqueId) return res.status(400).json({ message: 'uniqueId is required' });
		const {
			mergeFileName,
			fileIds,
			note,
			uploadedBy,
			sendingEmails,
			expiration,
			isLocked,
			unlockTime,
			isEncrypted,
			password,
			deleteAfterDownload,
			maxAccesses,
			inactivityDays,
			autoExtend,
			autoExtendThreshold,
			autoExtendBy
		} = req.body;
		if (!fileIds || !Array.isArray(fileIds) || fileIds.length === 0) {
			logger.warn('mergeFilesIntoZipUniqueId: fileIds array is missing or empty');
			return res.status(400).json({ message: 'fileIds array required' });
		}
		// Find all files by IDs
		const files = await File.find({ fileId: { $in: fileIds }});

		const zipLockKey = `zipmerge:${fileIds.sort().join(',')}`;
		await redis.set(zipLockKey, 'locked', 'EX', 60 * 60);
		if (!files || files.length <= 0) {
			logger.warn('mergeFilesIntoZipUniqueId: No files found for provided Unique IDs');
			return res.status(404).json({ message: 'No files found for provided for Unique IDs' });
		}
		if (files.length <= 0) {
			logger.warn('mergeFilesIntoZipUniqueId: All selected files have expired');
			return res.status(410).json({ message: 'All selected files have expired' });
		}
		const prefix = mergeFileName ? `${sanitizeFilename(mergeFileName)}` : '';
		// Prepare zip archive
		const zipFileId = `${prefix}_openbeam_cloud_zip_${generateId()}`;
		const zipFilename = `${zipFileId}.zip`;
		const zipFilePath = path.join(UPLOAD_DIR, zipFilename);

		const archive = archiver('zip', { zlib: { level: 9 } });
		const output = fs.createWriteStream(zipFilePath);

		archive.pipe(output);

		for (const file of files) {
			if (fs.existsSync(file.filePath)) {
				archive.file(file.filePath, { name: file.filename });
			} else {
				logger.warn(`File not found on disk: ${file.filePath}`);
			}
		}

		await archive.finalize();

		await new Promise((resolve, reject) => {
			output.on('close', resolve);
			output.on('error', reject);
		});

		for (const file of files) {
			try {
				await File.deleteOne({ _id: file._id });
				if (fs.existsSync(file.filePath)) {
					await fsExtra.remove(file.filePath);
				}
			} catch (err) {
				logger.error(`Failed to remove file: ${file.filePath} - ${err.message}`);
			}
		}

		await redis.del(zipLockKey);

		const hashedPassword = password ? bcrypt.hashSync(password, bcrypt.genSaltSync(10)) : '';

		let zipSize = 0;
		try {
			const stat = await fs.promises.stat(zipFilePath);
			zipSize = stat.size;
		} catch (e) {
			logger.error('Failed to stat zip file: ' + e.message);
		}

		const workspaceScoped = Boolean(req.body.workspaceId);
		const expireTime = workspaceScoped ? null : getExpiresTime(expiration || '30m');
		if(unlockTime){
			if(expireTime && new Date(unlockTime) > new Date(expireTime)){
				return res.status(400).json({ message: 'Unlock time cannot be after expiration time' });
			}
		}
		let contentHash;
		try {
			contentHash = await hashFileStream(fs.createReadStream(zipFilePath));
		} catch (err) {
			logger.error('Failed to hash file: ' + err.message);
		}
		const newFile = await File.create({
			fileId: zipFileId,
			uploadedBy: uploadedBy || '',
			filename: zipFilename,
			filePath: zipFilePath,
			size: zipSize,
			shareUrl: `${process.env.CLIENT_URL}/download/${zipFileId}`,
			fileUrl: `${process.env.API_URL}/api/files/${path.basename(zipFilePath)}`,
			downloadCount: 0,
			encrypted: !!isEncrypted,
			password: hashedPassword,
			uniqueId: uniqueId || null,
			note: note || '',
			sendingEmails: sendingEmails?.length > 0 ? sendingEmails : [],
			uploadedAt: new Date(),
			expiresAt: expireTime ? new Date(expireTime) : null,
			isLocked: !!isLocked,
			unlockTime: unlockTime || null,
			fileType: 'file',
			contentHash,
			deleteAfterDownload: workspaceScoped ? false : deleteAfterDownload,
			inactivityDays: workspaceScoped ? null : (inactivityDays ?? null),
			autoExtend,
			autoExtendThreshold,
			autoExtendBy,
			lastAccessAt: new Date(),
			maxAccesses: workspaceScoped ? null : (maxAccesses ?? null),
			workspaceId: req.body.workspaceId || null,
			workspaceSectionId: req.body.workspaceSectionId || null,
			workspacePinned: Boolean(req.body.workspacePinned),
			workspaceReviewStatus: req.body.workspaceReviewStatus || 'needs-review',
			workspaceOrderIndex: Number.isFinite(Number(req.body.workspaceOrderIndex)) ? Number(req.body.workspaceOrderIndex) : 0,
		});
		if(newFile){
			await updateRecentUploadsCache(uniqueId, newFile,"recent_uploads");
		}
		
		if (sendingEmails?.length > 0) {
			try {
				const { branding, emailTemplate } = await getSettingsFull();
				const { downloadNotificationEmail } = emailTemplate;
				const sendTasks = sendingEmails.map(email => {
					const data = {
						filename: zipFilename,
						link: `${process.env.CLIENT_URL}/download/${zipFileId}`,
						note: note || '',
						copyright: `${branding.copyright}`,
					};
					const html = fillTemplate(downloadNotificationEmail, data);
					return sendEmail(email, 'Your zipped file is ready', '', html);
				});
				Promise.all(sendTasks);
			} catch (err) {
				logger.error('Error sending email notifications:' + err.message);
			}
		}
		res.status(200).json({
			success: true,
			message:`${files.length} Files Merged successfully`,
			fileId: newFile.fileId, 
			downloadUrl: newFile.shareUrl, 
			filePath: zipFilePath, 
		});
		
	} catch (error) {
		logger.error('mergeFilesIntoZipUniqueId error: ',error);
		return res.status(500).json({ message: 'Internal server error' });
	}
};

export const mergeFilesIntoZip = async (req, res) => {
	try{
		const userId = req.user.id;
		if(!userId) return res.status(401).json({ message: 'userId is required' });
		const {
			mergeFileName,
			fileIds,
			note,
			uploadedBy,
			sendingEmails,
			expiration,
			isLocked,
			unlockTime,
			isEncrypted,
			password,
			deleteAfterDownload,
			maxAccesses,
			inactivityDays,
			autoExtend,
			autoExtendThreshold,
			autoExtendBy
		} = req.body;
		if (!fileIds || !Array.isArray(fileIds) || fileIds.length <= 0) {
			return res.status(400).json({ message: 'fileIds array required' });
		}
		const files = await File.find({ fileId: { $in: fileIds }, userId: { $in: [userId] }});
		if (!files || files.length <= 0) {
			return res.status(404).json({ message: 'No files found for provided IDs' });
		}
		if (files.length === 0) {
			return res.status(400).json({ message: 'All selected files have expired' });
		}
		const prefix = mergeFileName ? `${sanitizeFilename(mergeFileName)}-` : '';
		const zipFileId = `${prefix}openbeam_zip_${generateId()}`;
		const zipFilename = `${zipFileId}.zip`;
		const zipFilePath = path.join(UPLOAD_DIR, zipFilename);

		const archive = archiver('zip', { zlib: { level: 9 } });
		const output = fs.createWriteStream(zipFilePath);

		archive.pipe(output);

		for (const file of files) {
			if (fs.existsSync(file.filePath)) {
				archive.file(file.filePath, { name: file.filename });
			} else {
				logger.warn(`File not found on disk: ${file.filePath}`);
			}
		}

		await archive.finalize();

		await new Promise((resolve, reject) => {
			output.on('close', resolve);
			output.on('error', reject);
		});

		for (const file of files) {
			try {
				await File.deleteOne({ _id: file._id });
				if (fs.existsSync(file.filePath)) {
					await fsExtra.remove(file.filePath);
				}
			} catch (err) {
				logger.error(`Failed to remove file: ${file.filePath} - ${err.message}`);
			}
		}

		const hashedPassword = password ? bcrypt.hashSync(password, bcrypt.genSaltSync(10)) : '';

		let zipSize = 0;
		try {
			const stat = await fs.promises.stat(zipFilePath);
			zipSize = stat.size;
		} catch (e) {
			logger.error('Failed to stat zip file: ' + e.message);
		}

		const workspaceScoped = Boolean(req.body.workspaceId);
		const expireTime = workspaceScoped ? null : getExpiresTime(expiration || '30m');
		if(unlockTime){
			if(expireTime && new Date(unlockTime) > new Date(expireTime)){
				return res.status(400).json({ error: 'Unlock time cannot be after expiration time' });
			}
		}
		let contentHash;
		try {
			contentHash = await hashFileStream(fs.createReadStream(zipFilePath));
		} catch (err) {
			logger.error('Failed to hash file: ' + err.message);
		}
		await redis.del(`recent_uploads:${userId}`);
		const newFile = await File.create({
			fileId: zipFileId,
			filename: zipFilename,
			filePath: zipFilePath,
			uploadedBy: uploadedBy || '',
			size: zipSize,
			shareUrl: `${process.env.CLIENT_URL}/download/${zipFileId}`,
			fileUrl: `${process.env.API_URL}/api/files/${path.basename(zipFilePath)}`,
			downloadCount: 0,
			encrypted: !!isEncrypted,
			password: hashedPassword,
			userId: userId || req.user.id,
			uniqueId: null,
			note: note || '',
			sendingEmails: sendingEmails?.length > 0 ? sendingEmails : [],
			uploadedAt: new Date(),
			expiresAt: expireTime ? new Date(expireTime) : null,
			isLocked: !!isLocked,
			unlockTime: unlockTime || null,
			fileType: 'file',
			contentHash,
			deleteAfterDownload: workspaceScoped ? false : deleteAfterDownload,
			inactivityDays: workspaceScoped ? null : (inactivityDays ?? null),
			autoExtend,
			autoExtendThreshold,
			autoExtendBy,
			lastAccessAt: new Date(),
			maxAccesses: workspaceScoped ? null : (maxAccesses ?? null)
			,
			workspaceId: req.body.workspaceId || null,
			workspaceSectionId: req.body.workspaceSectionId || null,
			workspacePinned: Boolean(req.body.workspacePinned),
			workspaceReviewStatus: req.body.workspaceReviewStatus || 'needs-review',
			workspaceOrderIndex: Number.isFinite(Number(req.body.workspaceOrderIndex)) ? Number(req.body.workspaceOrderIndex) : 0
		});
		if(newFile){
			await updateRecentUploadsCache(userId || req.user.id, newFile,"recent_uploads");
		}
		if (sendingEmails?.length > 0) {
			try {
				const { branding, emailTemplate } = await getSettingsFull();
				const { downloadNotificationEmail } = emailTemplate;
				const sendTasks = sendingEmails.map(email => {
					const data = {
						filename: zipFilename,
						link: `${process.env.CLIENT_URL}/download/${zipFileId}`,
						note: note || '',
						copyright: `${branding.copyright}`,
					};
					const html = fillTemplate(downloadNotificationEmail, data);
					return sendEmail(email, `Your zipped file is ready`, '', html);
				});
				Promise.allSettled(sendTasks);
			} catch (err) {
				logger.error('Error sending email notifications:' + err.message);
			}
		}
		return res.status(200).json({
			success: true,
			message:`${files.length} Files Merged successfully`,
			fileId: newFile.fileId, downloadUrl: newFile.shareUrl});

	}catch(err){
		logger.error('mergeFilesIntoZip error: ' ,err);
		return res.status(500).json({ message: 'Internal server error' });
	}
};

export const cancelUpload = async (req, res) => {
	try {
		const fileId = req.body?.fileId || req.query?.fileId;
		if (!fileId) return res.status(400).json({ message: 'fileId is required' });
		const chunkDir = path.join(UPLOAD_DIR, fileId);
		const exists = await fsExtra.pathExists(chunkDir);

		if (!exists) {
			return res.status(200).json({ message: 'No chunks found', removed: false });
		}

		await fsExtra.remove(chunkDir);
		const blobFilePath = path.join(UPLOAD_DIR, `${fileId}-blob`);
		const uploadsActiveFilePath = path.join(UPLOAD_DIR, `${fileId}.uploads-active`);

		if (fs.existsSync(blobFilePath)) {
			fs.unlinkSync(blobFilePath);
		}
		if (fs.existsSync(uploadsActiveFilePath)) {
			fs.unlinkSync(uploadsActiveFilePath);
		}
		return res.status(200).json({ message: 'Chunks removed', removed: true });
	} catch (err) {
		logger.error('cancelUpload failed:', err);
		return res.status(500).json({ message: 'Failed to cancel upload' });
	}
};


export const tryDecryptFile = async(req,res)=>{
	if(!req.params.id) return res.status(400).json({ message: 'No Id Provided' });
	const{password} = req.body;
	if(!password) return res.status(400).json({ message: 'Password is required' });
	const file = await File.findOne({ fileId: req.params.id });
	if(!file){
		return res.status(404).json({ message: 'File not found' });
	}
    if (file.expiresAt && new Date() > new Date(file.expiresAt)) {
		await deleteOneFileAndCleanup({ file, redis });
        return res.status(404).json({ message: 'File has expired and was removed' });
    }
	if(file.encrypted){
		if(!password) return res.status(400).json({ message: 'Password is required' });
		const isMatch = await bcrypt.compare(password,file.password || '');
		if(!isMatch){
			return res.status(401).json({ message: 'Incorrect password' });
		}
	}
	await file.save();
	res.status(200).json({success:true,message:"File decrypted successfully",unlocked:true});
}

const removeFilesByIds = async (files) => {
	try {
		for (const file of files) {
			await deleteOneFileAndCleanup({ file, redis });
			logger.info(`Removed file ${file.fileId} due to expiration or max accesses`);
		}
	} catch (error) {
		logger.error('Error removing files: ' + error.message);
	}
}

export const getUploadStatus = async (req, res) => {
	const { fileId } = req.query;
	if (!fileId) return res.status(400).json({ error: 'Missing fileId' });
	const uploadedChunks = await redis.smembers(`upload:${fileId}:chunks`);
	if(uploadedChunks.length <= 0){
		return res.status(200).json({ uploadedChunks: [], meta: null });
	}
	const meta = await redis.hgetall(`upload:${fileId}:meta`);
	return res.json({ uploadedChunks: uploadedChunks.map(Number), meta });
};

