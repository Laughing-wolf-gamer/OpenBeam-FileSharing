import fsExtra from 'fs-extra';
import fs from 'fs';
import path from 'path';
import archiver from 'archiver';
import File from '../models/File.model.js';
import User from '../models/user.model.js';
import { sendEmail } from '../lib/email.controller.js';
import { hashFileStream } from '../lib/crypto.utils.js';
import { createHash } from 'node:crypto';
import logger from '../lib/winston.utils.js';
import { fillTemplate, generateId, getExpiresTime, getSettingsFull, sanitizeFilename, sanitizePath } from '../lib/other.utils.js';
import redis from '../lib/connectRed.js';
import { mergeQueue } from '../lib/mergeQueue.js';
import bcrypt from "bcryptjs"
import { UPLOAD_DIR } from '../middleware/uploader.middleware.js';
import { acquireMergeLock, calculateExpectedSize, cleanupChunksSafe, createFileRecord, mergeChunksStream, trackChunkUpload, updateMultipleFiles, updateRecentUploadsCache } from '../lib/Merge-Helpers/mergeChunksController.js';
import { tryCatch } from 'bullmq';

const { ensureDir, readdir, createWriteStream, remove } = fsExtra;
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
		deleteAfterFirstView = false,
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
		deleteAfterFirstView,
		maxAccesses: maxAccesses ?? null,
		requiredAccess: userId ? requiredAccess || false : false,
		dropZoneProxyUserId: dropZoneProxyUserId || null,
		dropzoneFile: dropzoneFile || false,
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

export const mergeChunks = async (
	req,
	res
) => {
	const { fileId, filename,payloadUserid } =
		req.body

	
	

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
			).sort(
				(a, b) =>
					parseInt(a) -
					parseInt(b)
			)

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
				logger.warn(`Size mismatch after merge: expected=${expectedSize} actual=${actualSize} reported=${size} file=${finalFilename}`);
			}
		} catch (e) {
			logger.error('Failed to stat merged file: ' + e.message);
		}

		await cleanupChunksSafe(
			chunkDir,
			lockPath
		)
		// Clear chunk tracking keys from Redis after successful upload
		await redis.del(`upload:${fileId}:chunks`);
		await redis.del(`upload:${fileId}:meta`);
		await redis.del(`upload:${fileId}:count`);
		await redis.del(`upload:${fileId}:merge_started`);
		let userId = req.user?.id == undefined ? payloadUserid : req.user?.id;
		logger.info(`Received merge request from userId: ${userId}`);
		const fileRecord = await createFileRecord({
			payload: req.body,
			finalFilePath,
			finalFilename,
			contentHash,
			actualSize,
			payloaduserId: req.body.userId,
			userId: userId
		})
		const willMergeZip = req.body?.willMergeZip || false;
		if(!willMergeZip){
			await updateRecentUploadsCache(
				userId ? userId : fileRecord.uniqueId,
				fileRecord,
				fileRecord.dropzoneFile ? "drop_zone_recent" : "recent_uploads"
			)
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

		return res.status(500).json({
			message:
				"Merge failed",
		})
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
        logger.error(`Upload cancelled for folder: ${fileId}`);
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
		files,userId,uploadedBy,uniqueId, encrypted,requiredAccess, sendingEmail } = req.body;

	if (!folderId || !Array.isArray(files) || files.length === 0) {
		return res.status(400).json({ error: 'Invalid folder upload data' });
	}
	const uploadedFiles = [];

	for (const file of files) {
		const {
			relativePath,
			originalName,
			size,
			createdAt,
			expiresAt,
			isLocked,
			unlockTime,
			password,
			note,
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
			if (size && size !== actualSize) {
				logger.warn(`Size mismatch (folder file): reported=${size} actual=${actualSize} path=${finalFilePath}`);
			}
		} catch (e) {
			logger.error('Failed to stat merged folder file: ' + e.message);
		}

		// Save to DB using actualSize
		const hashedPassword = password ? bcrypt.hashSync(password, bcrypt.genSaltSync(10)) : '';
		const expireTime = getExpiresTime(expiresAt || '30m');
		const {
			deleteAfterDownload = false,
			inactivityDays = null,
			autoExtend = false,
			autoExtendThreshold = 5,
			autoExtendBy = '1d',
			deleteAfterFirstView = false,
			maxAccesses = null
		} = req.body || {};
		const savedFile = await File.create({
			fileId: folderId,
			filename: finalFilename,
			filePath: finalFilePath,
			uploadedBy: uploadedBy,
			folderPath: safeRelativePath,
			size: actualSize,
			shareUrl: `${process.env.CLIENT_URL}/download/${folderId}`,
			fileUrl: `${process.env.API_URL}/api/files/${finalFilename}`,
			downloadCount: 0,
			encrypted: !!encrypted,
			password: hashedPassword,
			userId: userId || null,
			uniqueId: uniqueId || null,
			note: note || '',
			sendingEmail: sendingEmail?.length > 0 ? sendingEmail : [],
			uploadedAt: createdAt ? new Date(createdAt) : new Date(),
			expiresAt: expireTime ? new Date(expireTime) : null,
			isLocked: !!isLocked,
			unlockTime: unlockTime || null,
			fileType: 'folder',
			deleteAfterDownload,
			inactivityDays: inactivityDays ?? null,
			autoExtend,
			autoExtendThreshold,
			autoExtendBy,
			lastAccessAt: new Date()
			,deleteAfterFirstView,
			maxAccesses: maxAccesses ?? null,
			requiredAccess: requiredAccess || false
		});

		uploadedFiles.push(savedFile);

		if (userId) {
			try {
				const user = await User.findById(userId);
				if (user) {
					user.currentUploadedSize += actualSize;
					user.totalUploads += 1;
					await user.save();
				}
			} catch (err) {
				logger.error(`Error updating user upload size: ${err.message}`);
			}
		}
	}
	await cleanupFolderChunks(folderId);
	if (sendingEmail?.length > 0) {
		try {
			const{branding,emailTemplate} = await getSettingsFull();
			const{downloadNotificationEmail} = emailTemplate;
			const sendTasks = sendingEmail.map(email => {
				const data = {
					filename: `${uploadedFiles.length} file(s) in folder`,
					link: `${process.env.CLIENT_URL}/download/${folderId}`,
					note: uploadedFiles[0]?.note || '',
					copyright: `${branding.copyright}`,
				};
				const html = fillTemplate(downloadNotificationEmail, data);
				return sendEmail(email, 'Your folder is ready', '', html);
			});
			await Promise.all(sendTasks);
		} catch (err) {
			logger.error('Error sending email notifications:' + err.message);
		}
	}

	res.status(200).json({
		folderId,
		downloadUrl: `${process.env.CLIENT_URL}/download/${folderId}`,
		fileCount: uploadedFiles.length,
	});
};

/* 
export const downloadFolderById = async (req, res) => {
	const { folderId } = req.params;

	if (!folderId) {
		return res.status(400).json({ message: 'Missing folderId' });
	}
	const files = await File.find({ fileId: folderId ,fileType:"folder"}).lean();

	if (!files || files.length === 0) {
		return res.status(404).json({ message: 'No files found for this folder' });
	}
	const now = new Date();
	const hasExpiredFile = files.some(file => file.expiresAt && new Date(file.expiresAt) < now);
	if(hasExpiredFile){
		const folderPath = path.join(UPLOAD_DIR, folderId);
		if (await fsExtra.pathExists(folderPath)) {	
			await fsExtra.remove(folderPath);
		}
		return res.status(404).json({ message: 'One or more files have expired' });
	}
	try {
		res.setHeader('Content-Type', 'application/zip');
		res.setHeader('Content-Disposition', `attachment; filename="${folderId}.zip"`);

		const archive = archiver('zip', { zlib: { level: 9 } });
		archive.on('error', (err) => {
			logger.error(`Archiving error: ${err.message}`);
			res.status(500).end();
		});

		archive.pipe(res);

		// Add each file from chunks manually
		for (const fileMeta of files) {
			const { folderPath } = fileMeta;
			const chunksDir = path.join(UPLOAD_DIR, folderId, folderPath + '_chunks');
			const filePathInZip = folderPath.replace(/\\/g, '/');

			if (!fs.existsSync(chunksDir)) {
				logger.warn(`Skipped: Missing chunks dir ${chunksDir}`);
				continue;
			}

			const chunkFiles = (await fs.promises.readdir(chunksDir)).sort((a, b) => Number(a) - Number(b));
			const passThroughStream = new fs.PassThrough();

			archive.append(passThroughStream, { name: filePathInZip });

			for (const chunkName of chunkFiles) {
				const chunkPath = path.join(chunksDir, chunkName);
				await new Promise((resolve, reject) => {
					const stream = fs.createReadStream(chunkPath);
					stream.on('error', reject);
					stream.on('end', resolve);
					stream.pipe(passThroughStream, { end: false });
				});
			}
			passThroughStream.end();
			logger.info(`Added ${filePathInZip} to zip`);
		}

		await archive.finalize();
	} catch (err) {
		logger.error('Failed to stream folder zip ' + err.message);
		res.status(500).json({ message: 'Download failed' });
	}
}; */
export const getAllFolders = async (req, res) => {

	const userId = req.user.id;

	if (!userId)
		return res
			.status(400)
			.json({
				message: "User ID is required"
			});

	const cacheKey =
		`user_folders:${userId}`;

	try {

		/* -------------------------
		   1. CHECK REDIS CACHE
		-------------------------- */

		const cached = await redis.get(cacheKey);

		if (cached) {

			logger.info("CACHE HIT: folders");

			return res.status(200).json(
				JSON.parse(cached)
			);

		}

		logger.info("CACHE MISS: folders");

		/* -------------------------
		   2. FETCH FILES
		-------------------------- */

		const allUserFiles =
			await File.find({
				userId,
				fileType:{ $ne: 'file' },
				dropzoneFile: { $ne: true } // exclude dropzone files from recent uploads list
			}).lean();

		const folderGroups =
			new Map();

		for (const file of allUserFiles) {

			if (!folderGroups.has(
				file.fileId
			)) {

				folderGroups.set(
					file.fileId,
					[]
				);

			}

			folderGroups
				.get(file.fileId)
				.push(file);

		}

		const response = [];

		/* -------------------------
		   TREE BUILDER
		-------------------------- */

		function buildTree(files) {

			const root = [];
			const pathMap =
				new Map();

			let totalSize = 0;

			const sortedFiles =
				files.sort(
					(a, b) =>
						a.folderPath
							.localeCompare(
								b.folderPath
							)
				);

			for (const file of sortedFiles) {

				const pathParts =
					file.folderPath.split(
						"/"
					);

				let currentPath = "";

				let currentParent =
					root;

				pathParts.forEach(
					(part, index) => {

						const isLast =
							index ===
							pathParts.length - 1;

						currentPath =
							currentPath
								? `${currentPath}/${part}`
								: part;

						if (
							!pathMap.has(
								currentPath
							)
						) {

							const node = {

								type:
									isLast
										? "file"
										: "folder",

								name: part,

								...(isLast
									? {
											size:
												file.size
									  }
									: {
											children:
												[]
									  })

							};

							pathMap.set(
								currentPath,
								node
							);

							currentParent.push(
								node
							);

							if (
								isLast &&
								file.size
							) {

								totalSize +=
									file.size;

							}

						}

						if (!isLast) {

							currentParent =
								pathMap.get(
									currentPath
								).children;

						}

					}

				);

			}

			return {
				tree: root,
				totalSize
			};

		}

		/* -------------------------
		   BUILD RESPONSE
		-------------------------- */

		for (
			const [folderId, files]
			of folderGroups.entries()
		) {

			const sample =
				files[0];

			const {
				tree,
				totalSize
			} =
				buildTree(files);

			response.push({

				folderId,

				name:
					sample.folderPath
						?.split("/")
						?.[0]
					|| "Unnamed Folder",

				size: totalSize,

				filesCount:
					files.length,

				shareWith:
					sample.sendingEmail
					|| [],

				shareUrl:
					sample.shareUrl
					|| `${process.env.CLIENT_URL}/download/${folderId}`,

				createdAt:
					sample.uploadedAt
					|| sample.createdAt,

				tree,

				totalFolderSize:
					totalSize

			});

		}

		const result = {

			success: true,

			message:
				"All folders fetched successfully",

			folders: response

		};

		/* -------------------------
		   3. STORE IN REDIS
		-------------------------- */

		await redis.set(

			cacheKey,

			JSON.stringify(result),

			"EX",

			60 // seconds

		);

		return res
			.status(200)
			.json(result);

	} catch (err) {

		logger.error(
			"Error in getAllFolders: "
			+ err.message
		);

		return res
			.status(500)
			.json({
				message:
					"Failed to fetch folders"
			});

	}

};


export const getRecentFoldersByUniqueId = async (req, res) => {
	const {uniqueId} = req.query;
	
	if (!uniqueId) return res.status(404).json({ message: 'Unique ID is required' });
	const allUserFiles = await File.find({
		uniqueId, 
		fileType:{ $ne: 'file' },
		dropzoneFile: { $ne: true } // exclude dropzone files from recent uploads list
	}).lean();

	const folderGroups = new Map();

	for (const file of allUserFiles) {
		if (!folderGroups.has(file.fileId)) {
			folderGroups.set(file.fileId, []);
		}
		folderGroups.get(file.fileId).push(file);
	}

	const response = [];

	function buildTree(files) {
		const root = [];
		const pathMap = new Map();
		let totalSize = 0;

		const sortedFiles = files.sort((a, b) =>
			a.folderPath.localeCompare(b.folderPath)
		);

		for (const file of sortedFiles) {
			const pathParts = file.folderPath.split('/');
			let currentPath = '';
			let currentParent = root;

			pathParts.forEach((part, index) => {
				const isLast = index === pathParts.length - 1;
				currentPath = currentPath ? `${currentPath}/${part}` : part;

				if (!pathMap.has(currentPath)) {
					const node = {
						type: isLast ? 'file' : 'folder',
						name: part,
						...(isLast ? { size: file.size } : { children: [] })
					};
					pathMap.set(currentPath, node);
					currentParent.push(node);

					if (isLast && file.size) {
						totalSize += file.size;
					}
				}

				if (!isLast) {
					currentParent = pathMap.get(currentPath).children;
				}
			});
		}

		return { tree: root, totalSize };
	}

	for (const [folderId, files] of folderGroups.entries()) {
		const sample = files[0];

		const { tree, totalSize } = buildTree(files);

		response.push({
			folderId,
			name: sample.folderPath?.split('/')?.[0] || 'Unnamed Folder',
			size: totalSize,
			filesCount: files.length,
			tree,
			totalFolderSize: totalSize,
			note: sample.note || '',
			encrypted: sample.encrypted || false,
			fileType: sample.fileType || false,
			password: sample.password || false,
			isLocked: sample.isLocked || false,
			unlockTime: sample.unlockTime || null,
			expiresAt: sample.expiresAt || null,
			shareWith: sample.sendingEmail || [],
			shareUrl: sample.shareUrl || `${process.env.CLIENT_URL}/download/${folderId}`,
			createdAt: sample.uploadedAt || sample.createdAt,
			updatedAt: sample.updatedAt,
			deleteAfterDownload: sample.deleteAfterDownload || false,
			inactivityDays: sample.inactivityDays || 0,
			lastAccessAt: sample.lastAccessAt || null,
			autoExtend: sample.autoExtend || false,
			autoExtendThreshold: sample.autoExtendThreshold || 0,
			autoExtendBy: sample.autoExtendBy || 0,
			autoExtendedCount: sample.autoExtendedCount || 0,
		});
	}

	return res.status(200).json({
		success: true,
		message: 'All folders fetched successfully',
		folders: response
	});
};


export const deleteFolderBullkUnique = async (req, res) => {
	try {
		const { uniqueId } = req.query;
		const { folderIds } = req.body;
		if (!Array.isArray(folderIds) || folderIds.length === 0) {
			return res.status(400).json({ message: 'Invalid folderIds' });
		}

		for (const folderId of folderIds) {
			const folderPath = path.join(UPLOAD_DIR, folderId);

			try {
				if (await pathExists(folderPath)) {
					await remove(folderPath);
				} else {
					logger.warn(`[WORKER][SKIP] Folder already missing: ${folderPath}`);
				}
			} catch (err) {
				logger.error(`[WORKER][ERROR] Failed to delete folder: ${folderPath}, Error: ${err.message}`);
			}
		}
		await File.deleteMany({
			fileId: { $in: folderIds }, 
			uniqueId: { $in: [uniqueId] } ,
			fileType: { $ne: 'file' },
			dropzoneFile: { $ne: true }// exclude dropzone files from recent uploads list
		});
		try {
			const cacheKey = `user_folders:${uniqueId}`;
			await redis.del(cacheKey);
		} catch (error) {
			logger.error('Failed to clear Redis cache for uniqueId: ', error);
		}
		return res.status(200).json({ success: true, message: 'Folders deleted successfully', folderIds });
	} catch (error) {
		logger.error('Error in deleteFolderBullkUnique: ' + error.message);
		return res.status(500).json({ message: 'Internal server error' });
	}
};

export const deleteFolderBullk = async (req, res) => {
	try {
		const userId = req.user.id;
		const { folderIds } = req.body;
		if (!Array.isArray(folderIds) || folderIds.length <= 0) {
			return res.status(400).json({ message: 'Invalid folderIds' });
		}

		for (const folderId of folderIds) {
			const folderPath = path.join(UPLOAD_DIR, folderId);

			try {
				if (await pathExists(folderPath)) {
					await remove(folderPath);
				}
			} catch (err) {
				logger.error(`[WORKER][ERROR] Failed to delete folder: ${folderPath}, Error: ${err.message}`);
			}
		}
		await File.deleteMany({ 
			fileId: { $in: folderIds },
			userId: { $in: [userId] },
			fileType: { $ne: 'file' },
			dropzoneFile: { $ne: true }// exclude dropzone files from recent uploads list 
		});
		try {
			const cacheKey = `user_folders:${userId}`;
			await redis.del(cacheKey);
		} catch (error) {
			logger.error('Failed to clear Redis cache for userId: ', error);
		}
		return res.status(200).json({ success: true, message: 'Folders deleted successfully', folderIds });
		
	} catch (error) {
		logger.error('Error in deleteFolderBullk: ',error);
		return res.status(500).json({ message: 'Internal server error' });
	}
};

export const deleteFolderByUniqueId = async (req, res) => {
	try {
		const { folderId } = req.params;
		const { uniqueId } = req.query;
		if (!folderId) return res.status(400).json({ message: 'Missing folderId' });
		const folderPath = path.join(UPLOAD_DIR, folderId);
		if (await fsExtra.pathExists(folderPath)) {	
			await fsExtra.remove(folderPath);
		}
		const folder = await File.deleteMany({
			fileId: { $in: [folderId] },
			uniqueId:{$in: [uniqueId]},
			fileType: { $ne: 'file' },
			dropzoneFile: { $ne: true }// exclude dropzone files from recent uploads list
		});
		const cacheKey = `user_folders:${uniqueId}`;
		redis.del(cacheKey);
		if (!folder) return res.status(404).json({ message: 'Folder not found' });
		return res.status(200).json({
			success: true,
			message: 'Folder deleted successfully',
			folderId
		});
	} catch (error) {
		logger.error('Error in deleteFolderByUniqueId: ' + error.message);
		return res.status(500).json({ message: 'Internal server error' });
	}
};


export const deleteFolderById = async (req, res) => {
	try {
		const userId = req.user.id;
		const { folderId } = req.params;
		if(!userId) return res.status(400).json({ message: 'User ID is required' });
		
		if (!folderId) return res.status(400).json({ message: 'Missing folderId' });
		const folderPath = path.join(UPLOAD_DIR, folderId);
		if (await fsExtra.pathExists(folderPath)) {	
			await fsExtra.remove(folderPath);
		}
		const folder = await File.deleteMany({
			userId: { $in: [userId] },
			fileId: { $in: [folderId] },
			fileType: { $ne: 'file' },
			dropzoneFile: { $ne: true }// exclude dropzone files from recent uploads list
		});
		const cacheKey = `user_folders:${userId}`;
		await redis.del(cacheKey);
		if (!folder) return res.status(404).json({ message: 'Folder not found' });
		return res.status(200).json({
			success: true,
			message: 'Folder deleted successfully',
			folderId
		});
		
	} catch (error) {
		logger.error('Error in deleteFolderById: ' + error.message);
		return res.status(500).json({ message: 'Internal server error' });
	}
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
			deleteAfterFirstView,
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

		const expireTime = getExpiresTime(expiration || '30m');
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
			deleteAfterDownload,
			inactivityDays: inactivityDays ?? null,
			autoExtend,
			autoExtendThreshold,
			autoExtendBy,
			lastAccessAt: new Date(),
			deleteAfterFirstView,
			maxAccesses: maxAccesses ?? null,
		});
		if(newFile){
			// const keyBase = `recent_uploads:${uniqueId}`;

			/* try {
				const cached = await redis.get(keyBase);
				logger.info("File Record", newFile, "Parsed Recent Uploads Before Update", cached,"Key Base", keyBase);

				if (cached) {
					let parsed = JSON.parse(cached);

					parsed = parsed.filter(file => file._id !== newFile._id);

					parsed.unshift(newFile);

					parsed = parsed.slice(0, 10);

					await redis.set(keyBase, JSON.stringify(parsed), 'EX', 60 * 60);

				}else{
					await redis.set(keyBase, JSON.stringify([newFile]), 'EX', 60 * 60);
				}
			} catch (err) {
				logger.error('Failed to update recent uploads cache:', err);
			} */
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
		logger.error('mergeFilesIntoZipUniqueId error: ' + error.message);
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
			deleteAfterFirstView,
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
		const prefix = mergeFileName ? `${sanitizeFilename(mergeFileName)}` : '';
		const zipFileId = `${prefix}_openbeam_zip_${generateId()}`;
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

		const expireTime = getExpiresTime(expiration || '30m');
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
			deleteAfterDownload,
			inactivityDays: inactivityDays ?? null,
			autoExtend,
			autoExtendThreshold,
			autoExtendBy,
			lastAccessAt: new Date(),
			deleteAfterFirstView,
			maxAccesses: maxAccesses ?? null
		});
		if(newFile){
			// const keyBase = `recent_uploads:${userId || req.user.id}`;

			/* try {
				const cached = await redis.get(keyBase);
				if (cached) {
					let parsed = JSON.parse(cached);

					parsed = parsed.filter(file => file._id !== newFile._id);

					parsed.unshift(newFile);

					parsed = parsed.slice(0, 10);

					await redis.set(keyBase, JSON.stringify(parsed), 'EX', 60 * 60);

					logger.info(`Updated recent uploads cache for ${keyBase}`, parsed);
				}else{
					await redis.set(keyBase, JSON.stringify([newFile]), 'EX', 60 * 60);
				}
			} catch (err) {
				logger.error('Failed to update recent uploads cache:', err);
			} */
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
		logger.error('mergeFilesIntoZip error: ' + err.message);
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

export const deleteFileByUniqueId = async (req, res) => {
	try {
		const fileId = req.params.id;
		const uniqueId = req.query.uniqueId;
		const filetoDelte = await File.findOneAndDelete({uniqueId,fileId});
		if (!filetoDelte) {
			return res.status(404).json({ message: 'File not found' });
		}
		if(await fsExtra.pathExists(filetoDelte.filePath)){
			await fsExtra.remove(filetoDelte.filePath);
		}
		try {
			await redis.del(`recent_uploads:${filetoDelte.uniqueId}`);
			await redis.del("user_share_files");
		} catch (error) {
			logger.error('Failed to update recent uploads cache after deletion:', error);
		}
		return res.status(200).json({ message: 'File deleted successfully' ,fileId});
	} catch (error) {
		logger.error('Error deleting file: ' + error.message);
		res.status(500).json({ message: 'Internal server error' });
	}
}


export const deleteFile = async (req, res) => {
	try {
		const userId = req.user.id;
		if(!userId) return res.status(400).json({ message: 'User ID is required' });
		const fileId = req.params.id;
		if(!fileId) return res.status(404).json({ message: 'File not found' });
		let file = await File.findOneAndDelete({
			fileId,
			userId,
			fileType: { $ne: 'folder' },
		});
		if(!file){
			file = await File.findOneAndDelete({
				fileId,
				fileType: { $ne: 'folder' },
			});
		}
		if(!file){
			return res.status(404).json({ message: 'File not found' });
		}
		if(file.userId){
			const user = await User.findById(file.userId);
			if(user){
				user.currentUploadedSize -= file.size;
				await user.save();
			}
		}
		if (!file) {
			return res.status(404).json({ message: 'File not found' });
		}
		if(await fsExtra.pathExists(file.filePath)){
			await fsExtra.remove(file.filePath);
		}
		try {	
			await redis.del(`recent_uploads:${file.userId}`);
			await redis.del(`drop_zone_recent:${file.userId}`);
		} catch (error) {
			logger.error('Failed to update user uploaded size after deletion:', error);
		}
		try {
			const idForCache = file.userId || file.uniqueId;
			const userShareFilesPattern = `user_share_files`;
			await redis.del(`${userShareFilesPattern}`);// deleted the whole cache to avoid complexity of finding the right keys, since this is not a frequently used cache and will be repopulated on demand
		} catch (error) {
			logger.error('Failed to clear user share files cache after deletion:', error);
		}
		return res.status(200).json({ message: 'File deleted successfully',fileId });
	} catch (error) {
		logger.error('Error deleting file: ' + error.message);
		res.status(500).json({ message: 'Internal server error' });
	}
}

export const deleteBulkByUniqueId = async(req,res)=>{
	const { uniqueId } = req.query;
	const { ids } = req.body;
	
	if (!Array.isArray(ids) || ids.length === 0) {
		return res.status(400).json({ message: 'No file IDs provided.' });
	}
	const filesPaths = await Promise.all(
		ids.map(async (id) => {
			const file = await File.findOne({fileId:id,uniqueId});
			return file?.filePath || null;
		})
	);

	await Promise.all(
		filesPaths.filter(Boolean).map((filePath) => fsExtra.remove(filePath))
	);
	for (const path of filesPaths) {
		if (path && await fsExtra.pathExists(path)) {
			await fsExtra.remove(path);
		}
	}
	await File.deleteMany({ 
		fileId: { $in: ids }, 
		uniqueId: { $in: [uniqueId] },
		fileType: { $ne: 'folder' },
	});
	try {
		await redis.del(`recent_uploads:${uniqueId}`);
		const userShareFilesPattern = `user_share_files:${uniqueId}:*`;
		const keys = await redis.keys(userShareFilesPattern);
		if (keys && keys.length > 0) {
			await redis.del(...keys);
		}
	} catch (error) {
		logger.error('Failed to update recent uploads cache after bulk deletion:', error);
	}
	return res.status(200).json({ message: 'Files deleted successfully',ids });
}


export const deleteBulk = async (req, res) => {
	const userId = req.user.id;
	const { ids } = req.body;
	if (!Array.isArray(ids) || ids.length === 0) {
		return res.status(400).json({ error: 'No file IDs provided.' });
	}
	const filesPaths = await Promise.all(
		ids.map(async (id) => {
			const file = await File.findOne({
				fileId:id,
				userId,
				fileType: { $ne: 'folder' },
			});
			return file?.filePath || null;
		})
	);

	await Promise.all(
		filesPaths.filter(Boolean).map((filePath) => fsExtra.remove(filePath))
	);

	for (const path of filesPaths) {
		if (path && await fsExtra.pathExists(path)) {
			await fsExtra.remove(path);
		}
	}
	await File.deleteMany({ fileId: { $in: ids }, userId: { $in: [userId] }, fileType: { $ne: 'folder' } });
	try {
		await redis.del(`recent_uploads:${userId}`);
		await redis.del(`user_share_files:${userId}`);
	} catch (error) {
		logger.error('Failed to update recent uploads cache after bulk deletion:', error);
	}
	return res.status(200).json({ message: 'Files deleted successfully',ids });
};

export const tryDecryptFile = async(req,res)=>{
	if(!req.params.id) return res.status(400).json({ message: 'No Id Provided' });
	const{password} = req.query;
	if(!password) return res.status(400).json({ message: 'Password is required' });
	const file = await File.findOne({ fileId: req.params.id });
    if (file.expiresAt && new Date() > new Date(file.expiresAt)) {
        await fsExtra.remove(file.filePath)
        await File.deleteOne({ _id: file._id });
        return res.status(404).json({ message: 'File has expired and was removed' });
    }
	if(!file){
		return res.status(404).json({ message: 'File not found' });
	}
	if(file.encrypted){
		if(!password) return res.status(400).json({ message: 'Password is required' });
		const isMatch = await bcrypt.compare(password,file.password || '');
		if(!isMatch){
			return res.status(401).json({ message: 'Incorrect password' });
		}
	}
	await file.save();
	res.status(200).json({success:true,message:"File decrypted successfully",data:{
		unlocked:true,
	}});
}

export const getShareFile = async (req, res) => {
    const { id } = req.params;
    const share = await File.findOne({
		fileId: id,
		fileType: { $ne: 'folder' },
		dropzoneFile: { $ne: true }// exclude dropzone files from recent uploads list
	}).populate('brandingPreset','primaryColor backgroundStart backgroundEnd textColor logoUrl backgroundUrl');

    if (!share) {
        return res.status(404).json({ message: 'File not found' });
    }

    if (share.expiresAt && new Date() > new Date(share.expiresAt)) {
        await fsExtra.remove(share.filePath)
        await File.deleteOne({ _id: share._id });
        return res.status(404).json({ message: 'File has expired and was removed' });
    }

	// Smart expiry: inactivity & auto-extend on share view
	const nowShare = new Date();
	if(share.inactivityDays && share.lastAccessAt){
		const inactiveMs = nowShare - new Date(share.lastAccessAt);
		if(inactiveMs > share.inactivityDays * 24*60*60*1000){
			await fsExtra.remove(share.filePath);
			await File.deleteOne({ _id: share._id });
			return res.status(404).json({ message: 'File removed after inactivity' });
		}
	}
	if(share.autoExtend && share.expiresAt){
		const remainingMs = new Date(share.expiresAt) - nowShare;
		const totalLifetimeMs = (new Date(share.expiresAt) - new Date(share.uploadedAt));
		if(totalLifetimeMs > 0 && remainingMs / totalLifetimeMs < 0.25 && share.autoExtendedCount < 3){
			if((share.downloadCount + share.shareCount) >= share.autoExtendThreshold){
				try {
					const newExpire = getExpiresTime(share.autoExtendBy);
					share.expiresAt = new Date(newExpire);
					share.autoExtendedCount += 1;
				} catch(e){ logger.warn('Auto-extend failed '+e.message); }
			}
		}
	}
	// Ephemeral: delete after first view
	if(share.deleteAfterFirstView){
		const response = {...share.toObject()};
		try { await fsExtra.remove(share.filePath); } catch(e){ logger.warn('Fail remove ephemeral view '+e.message); }
		await File.deleteOne({ _id: share._id });
		return res.json(response);
	}
	share.shareCount++;
	share.lastAccessAt = nowShare;
	if(share.maxAccesses && (share.downloadCount + share.shareCount) >= share.maxAccesses){
		const response = {...share.toObject()};
		try { await fsExtra.remove(share.filePath); } catch(e){ logger.warn('Fail remove after maxAccess share '+e.message); }
		await File.deleteOne({ _id: share._id });
		return res.json(response);
	}
	await share.save();

    res.json(share);
}

export const setShareFiles = async(req,res)=>{
	const {id} = req.params;
	const file = await File.findOne({ fileId: id ,fileType: { $ne: 'folder' }, dropzoneFile: { $ne: true }});
	if(!file){
		return res.status(404).json({ message: 'File not found' });
	}
    if (file.expiresAt && new Date() > new Date(file.expiresAt)) {
        await fsExtra.remove(file.filePath)
        await File.deleteOne({ _id: file._id });
        return res.status(404).json({ message: 'File has expired and was removed' });
    }
	file.sharedWith++;
	const updatedFile = await file.save();
	if(req.body.userId){
		const user = await User.findById(req.body.userId);
		user.totalFileShares++;
		await user.save();
	}
	res.status(200).json({success:true,message:"File shared successfully",file:updatedFile});
}

export const getDropZoneUserFiles = async(req,res)=>{
	const userId = req.user.id;
	if(!userId) return res.status(404).json({success:true, message: 'User ID is required' });
	const keyBase = `drop_zone_recent:${userId}`;
	const fetchFiles = async ()=>{
		const files = await File.find({
			userId,
			dropzoneFile: { $in: true },
			fileType: { $ne: 'folder' },
		}).sort({createdAt:-1});
		await redis.set(keyBase, JSON.stringify(files), 'EX', 60 * 5); // cache for 5 minutes
		return files;
	}
	const cached = await redis.get(keyBase);
	if (cached) {
		const parsed = JSON.parse(cached);
		if(parsed && Array.isArray(parsed) && parsed.length <= 0){
			const files = await fetchFiles();
			return res.status(200).json({success:true,message:"Files fetched successfully!", files });
		}
		return res.status(200).json({success:true,message:"Files fetched successfully!", files: parsed });
	}
	const files = await fetchFiles();
	return res.status(200).json({success:true,message:"Files fetched successfully!", files});
}

export const getUsersShareFiles = async (req, res) => {

	const sortFilesFromCache = (
		files,
		sortBy = "createdAt",
		sortDirection = "desc"
	) => {
		if (!Array.isArray(files) || files.length === 0)
			return files;

		const allowedSortFields = [
			"createdAt",
			"filename",
			"size",
			"expiresAt"
		];

		const sortField = allowedSortFields.includes(sortBy)
			? sortBy
			: "createdAt";

		const direction =
			sortDirection === "asc" ? 1 : -1;

		return files.sort((a, b) => {
			let valA = a?.[sortField];
			let valB = b?.[sortField];

			if (valA === undefined) return 1;
			if (valB === undefined) return -1;

			// Numeric sorting (size)
			if (sortField === "size") {
				valA = Number(valA);
				valB = Number(valB);
				return (valA - valB) * direction;
			}

			// Date sorting
			if (
				sortField === "createdAt" ||
				sortField === "expiresAt"
			) {
				valA = new Date(valA).getTime();
				valB = new Date(valB).getTime();
				return (valA - valB) * direction;
			}

			// String sorting
			return (
				String(valA).localeCompare(
					String(valB),
					undefined,
					{
						numeric: true,
						sensitivity: "base"
					}
				) * direction
			);
		});
	};
	const {
		page = 1,
		limit = 10,
		keyword,
		sortBy = "createdAt",
		sortDirection = "desc",
		dateRangeStart,
		dateRangeEnd,
		fileType,
		sizeRangeMin,
		sizeRangeMax,
	} = req.query;

	const pageInt = parseInt(page);
	const limitInt = parseInt(limit);

	const sort = {};
	const filter = {
		userId: req.user.id,
		fileType: { $ne: "folder" },
		dropzoneFile: { $ne: true }// exclude dropzone files from recent uploads list
	};

	/* SORT */

	if (sortBy) {
		sort[sortBy] =
			sortDirection === "asc" ? 1 : -1;
	}

	/* KEYWORD */

	if (keyword?.trim()) {

		const currentKeyword =
			keyword.trim();

		filter.$or = [
			{
				filename: {
					$regex: currentKeyword,
					$options: "i",
				},
			},
			{
				$expr: {
					$regexMatch: {
						input: {
							$toString: "$size",
						},
						regex: currentKeyword,
						options: "i",
					},
				},
			},
		];

	}

	/* FILE TYPE */

	if (fileType && fileType !== "all") {

		filter.fileType = {
			$regex: `^${fileType}`,
			$options: "i",
		};

	}

	/* DATE RANGE */

	if (dateRangeStart || dateRangeEnd) {

		filter.createdAt = {};

		if (dateRangeStart) {
			filter.createdAt.$gte =
				new Date(dateRangeStart);
		}

		if (dateRangeEnd) {
			filter.createdAt.$lte =
				new Date(dateRangeEnd);
		}

	}

	/* SIZE RANGE */

	if (sizeRangeMin || sizeRangeMax) {

		filter.size = {};

		if (sizeRangeMin) {
			filter.size.$gte =
				Number(sizeRangeMin);
		}

		if (sizeRangeMax) {
			filter.size.$lte =
				Number(sizeRangeMax);
		}

	}

	const cacheKey =
		`user_share_files:
		${req.user.id}:
		${pageInt}:
		${limitInt}:
		${sortBy}:
		${sortDirection}:
		${keyword || ""}:
		${fileType || ""}:
		${dateRangeStart || ""}:
		${dateRangeEnd || ""}:
		${sizeRangeMin || ""}:
		${sizeRangeMax || ""}`;

	let files;
	let total;

	const cached = await redis.get(cacheKey);

	if (cached) {
		const parsed = JSON.parse(cached);

		files = parsed.files;
		total = parsed.total;
		files = sortFilesFromCache(
			files,
			sortBy,
			sortDirection
		);

	} else {
		const sort = {
			[sortBy]:
				sortDirection === "asc" ? 1 : -1
		};

		files = await File.find(filter)
			.sort(sort)
			.skip((page - 1) * limit)
			.limit(limit)
			.populate("userId")
			.lean();

		total = await File.countDocuments(
			filter
		);

		await redis.set(
			cacheKey,
			JSON.stringify({
				files,
				total
			}),
			"EX",
			60
		);
	}

	return res.status(200).json({

		success: true,
		message:
			"Files fetched successfully",

		files,

		pagination: {
			total,
			page: pageInt,
			limit: limitInt,
			totalPages:
				Math.ceil(
					total / limitInt
				),
		},

	});
};

export const getRecentUploadsByUniqueId = async (req, res) => {
    const { uniqueId } = req.query;

    if (!uniqueId) {
        return res.status(400).json({
            success: false,
            message: 'Unique ID is required'
        });
    }


    try {
    	const cacheKey = `recent_uploads:${uniqueId}`;
        const cached = await redis.get(cacheKey);

        if (cached) {
            return res.status(200).json({
                success: true,
                files: JSON.parse(cached),
                source: 'cache'
            });
        }

        const files = await File.find({
            uniqueId,
            fileType: "file",
			dropzoneFile: { $ne: true }
        })
        .sort({ createdAt: -1 })
        .limit(10);

        if (files.length > 0) {
			logger.info("Fetched recent uploads for uniqueId", uniqueId, "from DB - files:", files);
			await updateMultipleFiles(uniqueId, files,"recent_uploads");
        }

        return res.status(200).json({
            success: true,
            files,
            source: 'db'
        });

    } catch (err) {
		logger.error(`Error fetching recent uploads for uniqueId ${uniqueId}:`,err);
        return res.status(500).json({
            success: false,
            message: 'Unique ID Internal Server Error'
        });
    }
};

export const getRecentUploads = async (req, res) => {
    try {
        const userId = req.user?.id;

        if (!userId) {
            return res.status(400).json({
                success: false,
                message: 'User ID is required'
            });
        }

        const user = await User.findById(userId).select('_id');
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        const cacheKey = `recent_uploads:${userId}`;

        const cached = await redis.get(cacheKey);
        if (cached) {
            const files = JSON.parse(cached);

            logger.info(`Fetched recent uploads for userId ${userId} - ${files.length} files (from cache)`);

            return res.status(200).json({
                success: true,
                message: "Your Files Loaded Successfully!",
                files,
                source: 'cache'
            });
        }

        const files = await File.find({
            userId,
            fileType: "file",
			dropzoneFile: { $ne: true }// exclude dropzone files from recent uploads list
        })
        .sort({ createdAt: -1 })
        .limit(10);

        logger.info(`Queried recent uploads for userId ${userId} from DB - ${files.length} files`);

        if (files.length > 0) {
			await redis.del("user_share_files"); // Clear any existing cache for this uniqueId before setting new cache
            // await redis.set(cacheKey, JSON.stringify(files), 'EX', 60);
			await updateMultipleFiles(userId, files,"recent_uploads");
        }

        return res.status(200).json({
            success: true,
            message: "Your Files Loaded Successfully!",
            files,
            source: 'db'
        });

    } catch (err) {
        logger.error(`Error fetching recent uploads: ${err.message}`);

        return res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

export const updateFileLifecycle = async (req, res) => {
	const userId = req.user.id;
	const { id } = req.params;
	if(!id) return res.status(400).json({ message: 'Missing id' });
	const file = await File.findOne({
		fileId: id,
		userId,
		fileType: 'file',
		dropzoneFile: { $ne: true }
	});
	if(!file) return res.status(404).json({ message: 'File not found' });

	if(req.user && file.userId && file.userId.toString() !== req.user.id){
		return res.status(403).json({ message: 'Not allowed to modify this file' });
	}

	const fields = [
		'deleteAfterDownload',
		'inactivityDays',
		'autoExtend',
		'autoExtendThreshold',
		'autoExtendBy',
		'deleteAfterFirstView',
		'maxAccesses'
	];

	let changed = false;
	for(const f of fields){
		if(Object.prototype.hasOwnProperty.call(req.body, f)){
			switch(f){
				case 'deleteAfterDownload':
				case 'autoExtend':
				case 'deleteAfterFirstView':
					file[f] = !!req.body[f];
					break;
				case 'inactivityDays':
					file[f] = (req.body[f] === null || req.body[f] === '' || req.body[f] === undefined) ? null : Number(req.body[f]);
					break;
				case 'autoExtendThreshold':
				case 'maxAccesses':
					file[f] = req.body[f] === null || req.body[f] === '' || req.body[f] === undefined ? null : Number(req.body[f]);
					break;
				case 'autoExtendBy':
					file[f] = typeof req.body[f] === 'string' ? req.body[f] : file[f];
					break;
				default:
					file[f] = req.body[f];
			}
			changed = true;
		}
	}

	if(!changed){
		return res.status(400).json({success:false, message: 'No lifecycle fields provided' });
	}
	const totalAccesses = (file.downloadCount || 0) + (file.shareCount || 0);
	if(file.deleteAfterFirstView && totalAccesses > 0){
		try { await fsExtra.remove(file.filePath); } catch(e){ logger.warn('Failed remove after enabling deleteAfterFirstView '+e.message); }
		await File.deleteOne({ _id: file._id });
		return res.json({ success:true, deleted:true, reason:'deleteAfterFirstView already satisfied' });
	}
	if(file.maxAccesses && totalAccesses >= file.maxAccesses){
		try { await fsExtra.remove(file.filePath); } catch(e){ logger.warn('Failed remove after lowering maxAccesses '+e.message); }
		await File.deleteOne({ _id: file._id });
		return res.json({ success:true, deleted:true, reason:'maxAccesses reached' });
	}
	if(file.deleteAfterDownload && (file.downloadCount || 0) > 0){
		try { await fsExtra.remove(file.filePath); } catch(e){ logger.warn('Failed remove after enabling deleteAfterDownload '+e.message); }
		await File.deleteOne({ _id: file._id });
		return res.json({ success:true, deleted:true, reason:'deleteAfterDownload already satisfied' });
	}

	await file.save();
	res.status(200).json({ success:true,message:"File updated successfully", deleted:false, file });
};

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

