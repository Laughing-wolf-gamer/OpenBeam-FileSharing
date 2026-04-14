import fsExtra from 'fs-extra';
import fs from 'fs';
import path from 'path';
import archiver from 'archiver';
import { UPLOAD_DIR } from '../lib/multer.utils.js';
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
export const uploadChunk = async (req, res) => {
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
};


export const mergeChunks = async (req, res) => {
	const { settings } = await getSettingsFull();
    if (settings?.maintainanceMode?.isInMaintainance) {
        return res.status(503).json({ message: 'Uploads are disabled during maintenance.' });
    }
	const userId = req.user?.id;
	logger.info(`Received merge request from userId: ${userId}`);
	const { 
		fileId, 
		filename, 
		size, 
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

	// Sanitize the filename before saving
	const sanitizedBaseName = sanitizeFilename(filename);
	const finalFilename = `${Date.now()}-${sanitizedBaseName}`;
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
  const hashedPassword = req.body.password
    ? bcrypt.hashSync(req.body.password, bcrypt.genSaltSync(10))
    : '';

	/* const requestedSlug = normalizeCustomLink(req.body.customLink);
    let customLink = null;
    if (requestedSlug) {
        const exists = await File.findOne({ customLink: requestedSlug }).select('_id').lean();
        if (!exists) customLink = requestedSlug;
    } */
	console.log(`Merging chunks for file: ${fileId} userId ${userId} uniqueId: ${uniqueId}`,req.body);
	
	const fileRecordPayload = {
		fileId,
		uploadedBy: req.body.uploadedBy || '',
		filename: finalFilename, // already sanitized
		filePath: finalFilePath,
		size: actualSize,
		originalSize,
		shareUrl: `${process.env.CLIENT_URL}/d/${fileId}`,
		/* shareUrl: customLink
			? `${process.env.CLIENT_URL}/c/${customLink}`
			: `${process.env.CLIENT_URL}/d/${fileId}`, */
		fileUrl: `${process.env.API_URL}/api/files/${path.basename(finalFilePath)}`,
		downloadCount: 0,
		encrypted: encrypted ?? false,
		password: hashedPassword,
		userId: userId || null,
		uniqueId: uniqueId || '',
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
	if (!willMergeZip) {
		const keyBase = fileRecord.userId != undefined ? `recent_uploads:${fileRecord.userId}`: `recent_uploads:${fileRecord.uniqueId}`;

		try {
			const cached = await redis.get(keyBase);
			console.log("File Record", fileRecord, "Parsed Recent Uploads Before Update", cached,"Key Base", keyBase);

			if (cached) {
				let parsed = JSON.parse(cached);

				// 🔹 Remove duplicate if exists
				parsed = parsed.filter(file => file._id !== fileRecord._id);

				// 🔹 Add new file at top (latest first)
				parsed.unshift(fileRecord);

				// 🔹 Keep only latest 10 files
				parsed = parsed.slice(0, 10);

				await redis.set(keyBase, JSON.stringify(parsed), 'EX', 60 * 60);

				logger.info(`Updated recent uploads cache for ${keyBase}`, parsed);
			}else{
				// If no cache exists, set it with the new file as the first entry
				await redis.set(keyBase, JSON.stringify([fileRecord]), 'EX', 60 * 60);
				logger.info(`Initialized recent uploads cache for ${keyBase} with first entry`, fileRecord);
			}
		} catch (err) {
			logger.error('Failed to update recent uploads cache:', err);
		}
	}
	if (userId) {
		try {
			const user = await User.findById(userId);
			if (user) {
				user.currentUploadedSize += actualSize; // use real merged size
				user.totalUploads += 1;
				await user.save();
			}
		} catch (err) {
			logger.error('Error updating user:' + err.message);
		}
	}

	if (!willMergeZip && req.body.uploadedBy) {
		const { branding, emailTemplate } = await getSettingsFull();
		const { downloadNotificationEmail } = emailTemplate;
		try {
			const data = {
				filename: `${fileRecord.filename}`,
				link: `${process.env.CLIENT_URL}/d/${fileId}`,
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
					link: `${process.env.CLIENT_URL}/d/${fileId}`,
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
	
};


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
	const { settings } = await getSettingsFull();
    if (settings?.maintainanceMode?.isInMaintainance) {
        return res.status(503).json({ message: 'Uploads are disabled during maintenance.' });
    }
    const fileId = req.headers['file-id'];
    const chunkNumber = req.headers['chunk-number'];
    const filePathHeader = req.headers['file-path'];
    const canceled = req.headers['x-cancel'] === 'true';
    const headerChunkSize = req.headers['x-chunk-size'] ? Number(req.headers['x-chunk-size']) : null;

    await touchLockFile(fileId);
    await touchActiveMarker();

    if (!fileId || !chunkNumber || !filePathHeader) {
        logger.warn(`❌ Missing required headers: ${JSON.stringify({ fileId, chunkNumber, filePathHeader })}`);
        return res.status(400).json({ error: 'Missing required headers' });
    }

    const safePath = sanitizePath(filePathHeader);
    const chunkDir = path.join(UPLOAD_DIR, fileId, safePath + '_chunks');
    const outPath = path.join(chunkDir, String(chunkNumber));

    if (canceled) {
        await fsExtra.remove(path.join(UPLOAD_DIR, fileId));
        logger.error(`🛑 Upload cancelled for folder: ${fileId}`);
        return res.sendStatus(200);
    }

    try {
        await fsExtra.ensureDir(chunkDir);

        // Use Busboy's req.files.chunk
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

        logger.info(`✅ Chunk saved: ${outPath}`);
        res.sendStatus(200);
    } catch (err) {
        logger.error(`❌ Failed to save chunk: ${outPath}`);
        res.status(500).json({ error: 'Failed to save chunk' });
    }
};

/* export const uploadFolderChunk = async (req, res) => {
	const fileId = req.headers['file-id'];
	const chunkNumber = req.headers['chunk-number'];
	const filePathHeader = req.headers['file-path'];
	const canceled = req.headers['x-cancel'] === 'true';
	const headerChunkSize = req.headers['x-chunk-size'] ? Number(req.headers['x-chunk-size']) : null;
	await touchLockFile(fileId);
	await touchActiveMarker();
	if (!fileId || !chunkNumber || !filePathHeader) {
		logger.warn(`❌ Missing required headers: ${JSON.stringify({ fileId, chunkNumber, filePathHeader })}`);
		return res.status(400).json({ error: 'Missing required headers' });
	}

	const safePath = sanitizePath(filePathHeader);
	const chunkDir = path.join(UPLOAD_DIR, fileId, safePath + '_chunks');
	const outPath = path.join(chunkDir, String(chunkNumber));

	if (canceled) {
		await fsExtra.remove(path.join(UPLOAD_DIR, fileId));
		logger.error(`🛑 Upload cancelled for folder: ${fileId}`);
		return res.sendStatus(200);
	}

	try {
		await fsExtra.ensureDir(chunkDir);

		if (req.file?.path) {
		await fsExtra.move(req.file.path, outPath, { overwrite: true });
		} else if (req.file?.buffer) {
		await fs.promises.writeFile(outPath, req.file.buffer);
		} else {
		return res.status(400).json({ error: 'Missing chunk data' });
		}

		if (headerChunkSize !== null) {
		const st = await fsExtra.stat(outPath);
		if (st.size !== headerChunkSize) {
			await fsExtra.remove(outPath).catch(() => {});
			return res.status(400).json({ error: `Chunk size mismatch at ${chunkNumber}: got=${st.size}, expected=${headerChunkSize}` });
		}
		}

		logger.info(`✅ Chunk saved: ${outPath}`);
		res.sendStatus(200);
	} catch (err) {
		logger.error(`❌ Failed to save chunk: ${outPath}`);
		res.status(500).json({ error: 'Failed to save chunk' });
	}
};
 */

export const mergeFolderChunks = async (req, res) => {
	const { folderId, files, userId,uploadedBy,uniqueId, encrypted,requiredAccess, sendingEmail } = req.body;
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
			logger.warn(`❌ Missing chunk folder: ${chunkFolder}`);
			continue;
		}

		await fsExtra.ensureDir(path.dirname(finalFilePath));

		const chunkFiles = (await fs.promises.readdir(chunkFolder)).sort((a, b) => Number(a) - Number(b));
		const writeStream = fsExtra.createWriteStream(finalFilePath);
		writeStream.setMaxListeners(0); // prevent warnings due to internal listeners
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

		logger.info(`✅ Merged file created: ${finalFilePath}`);

		// Determine actual merged file size (override any client-reported size)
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
		// Smart expiry fields (optional in payload root for folder each file inherits)
		const {
			deleteAfterDownload = false,
			inactivityDays = null,
			autoExtend = false,
			autoExtendThreshold = 5,
			autoExtendBy = '1d',
			deleteAfterFirstView = false,
			maxAccesses = null
		} = req.body || {};
		logger.info(`Merging folder chunks for folder: ${uniqueId}`);
		const savedFile = await File.create({
			fileId: folderId,
			filename: finalFilename,
			filePath: finalFilePath,
			uploadedBy: uploadedBy,
			folderPath: safeRelativePath,
			size: actualSize,
			shareUrl: `${process.env.CLIENT_URL}/d/${folderId}`,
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
					user.currentUploadedSize += actualSize; // use real merged size
					user.totalUploads += 1;
					await user.save();
				}
			} catch (err) {
				logger.error(`Error updating user upload size: ${err.message}`);
			}
		}
	}

	// ✅ Cleanup after writing final files
	await cleanupFolderChunks(folderId);

	// ✅ Email notifications
	if (sendingEmail?.length > 0) {
		try {
			const{branding,emailTemplate} = await getSettingsFull();
			const{downloadNotificationEmail} = emailTemplate;
			const sendTasks = sendingEmail.map(email => {
				const data = {
					filename: `${uploadedFiles.length} file(s) in folder`,
					link: `${process.env.CLIENT_URL}/d/${folderId}`,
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
		downloadUrl: `${process.env.CLIENT_URL}/d/${folderId}`,
		fileCount: uploadedFiles.length,
	});
};


export const downloadFolderById = async (req, res) => {
	const { folderId } = req.params;

	if (!folderId) {
		return res.status(400).json({ message: 'Missing folderId' });
	}

	// Fetch all files linked to this folderId from DB
	const files = await File.find({ fileId: folderId ,fileType:"folder"});

	if (!files || files.length === 0) {
		return res.status(404).json({ message: 'No files found for this folder' });
	}
	const now = new Date();
	const hasExpiredFile = files.some(file => file.expiresAt && new Date(file.expiresAt) < now);
	if(hasExpiredFile){
		const folderPath = path.join(UPLOAD_DIR, folderId);
		if (await fsExtra.pathExists(folderPath)) {	
			await fsExtra.remove(folderPath); // This removes the entire folder recursively
			logger.info(`[UPLOADS FOLDER] Entire folder removed: ${folderPath}`);
		}
		// Find the folder by ID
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
			const filePathInZip = folderPath.replace(/\\/g, '/'); // for cross-platform zip path

			if (!fs.existsSync(chunksDir)) {
				logger.warn(`❌ Skipped: Missing chunks dir ${chunksDir}`);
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
			logger.info(`✅ Added ${filePathInZip} to zip`);
		}

		await archive.finalize();
		logger.info(`📦 Folder ${folderId} streamed as zip`);
	} catch (err) {
		logger.error('❌ Failed to stream folder zip ' + err.message);
		res.status(500).json({ message: 'Download failed' });
	}
};

export const getAllFolders = async (req, res) => {
	const userId = req.user.id;
	if (!userId) return res.status(400).json({ message: 'User ID is required' });
	try {
		const allUserFiles = await File.find({ userId ,fileType:"folder"}).lean();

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
				shareWith: sample.sendingEmail || [],
				shareUrl: sample.shareUrl || `${process.env.CLIENT_URL}/d/${folderId}`,
				createdAt: sample.uploadedAt || sample.createdAt,
				tree,
				totalFolderSize: totalSize // ✅ New field added
			});
		}

		return res.status(200).json({
			success: true,
			message: 'All folders fetched successfully',
			folders: response
		});
	} catch (err) {
		logger.error('Error in getAllFolders:' + err.message);
		return res.status(500).json({ message: 'Failed to fetch folders' });
	}
};


export const getRecentFoldersByUniqueId = async (req, res) => {
	const {uniqueId} = req.query;
	
	if (!uniqueId) return res.status(404).json({ message: 'Unique ID is required' });
	const allUserFiles = await File.find({ uniqueId ,fileType:"folder"}).lean();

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
			shareUrl: sample.shareUrl || `${process.env.CLIENT_URL}/d/${folderId}`,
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
					await remove(folderPath); // This removes the entire folder recursively
					logger.info(`[WORKER][FOLDER DELETED] Entire folder removed: ${folderPath}`);
				} else {
					logger.warn(`[WORKER][SKIP] Folder already missing: ${folderPath}`);
				}
			} catch (err) {
				logger.error(`[WORKER][ERROR] Failed to delete folder: ${folderPath}, Error: ${err.message}`);
			}
		}
		await File.deleteMany({ fileId: { $in: folderIds }, uniqueId: { $in: [uniqueId] } });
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
					await remove(folderPath); // This removes the entire folder recursively
					logger.info(`[WORKER][FOLDER DELETED] Entire folder removed: ${folderPath}`);
				} else {
					logger.warn(`[WORKER][SKIP] Folder already missing: ${folderPath}`);
				}
			} catch (err) {
				logger.error(`[WORKER][ERROR] Failed to delete folder: ${folderPath}, Error: ${err.message}`);
			}
		}
		await File.deleteMany({ fileId: { $in: folderIds }, userId: { $in: [userId] } });
		return res.status(200).json({ success: true, message: 'Folders deleted successfully', folderIds });
		
	} catch (error) {
		logger.error('Error in deleteFolderBullk: ' + error.message);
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
			await fsExtra.remove(folderPath); // This removes the entire folder recursively
			logger.info(`[UPLOADS FOLDER] Entire folder removed: ${folderPath}`);
		}
		// Find the folder by ID
		const folder = await File.deleteMany({ fileId: { $in: [folderId] }, uniqueId:{$in: [uniqueId]}});
		if (!folder) return res.status(404).json({ message: 'Folder not found' });
		logger.info(`[DATABASE] Folder records deleted for folderId: ${folderId}`);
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
		const { folderId } = req.params;
		if (!folderId) return res.status(400).json({ message: 'Missing folderId' });
		const folderPath = path.join(UPLOAD_DIR, folderId);
		if (await fsExtra.pathExists(folderPath)) {	
			await fsExtra.remove(folderPath); // This removes the entire folder recursively
			logger.info(`[UPLOADS FOLDER] Entire folder removed: ${folderPath}`);
		}
		// Find the folder by ID
		const folder = await File.deleteMany({ fileId: { $in: [folderId] } });
		if (!folder) return res.status(404).json({ message: 'Folder not found' });
		logger.info(`[DATABASE] Folder records deleted for folderId: ${folderId}`);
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

		// Set Redis lock for all files being merged
		logger.info(`Setting Redis lock for zip merge with uniqueId: ${uniqueId} and fileIds: ${fileIds.join(',')}`);
		const zipLockKey = `zipmerge:${fileIds.sort().join(',')}`;
		await redis.set(zipLockKey, 'locked', 'EX', 60 * 60); // 1 hour expiry (adjust as needed)
		if (!files || files.length <= 0) {
			logger.warn('mergeFilesIntoZipUniqueId: No files found for provided Unique IDs');
			return res.status(404).json({ message: 'No files found for provided for Unique IDs' });
		}
		

		// Filter out expired files
		/* const now = new Date();
		const cleanupTasks = [];
		const validFiles = [];

		for (const file of files) {
			if (file.expiresAt && new Date(file.expiresAt) <= now) {
				cleanupTasks.push((async () => {
					try {
						// Remove from local storage first
						if (await fsExtra.pathExists(file.filePath)) {
							await fsExtra.remove(file.filePath);
						}

						// Remove expired file from DB
						await File.deleteOne({ _id: file._id });

						logger.info(`Removed expired file: ${file.filename}`);
					} catch (err) {
						logger.error(`Failed to remove expired file: ${file.filename} - ${err.message}`);
					}
				})());
			} else {
				validFiles.push(file);
			}
		}

		// Run all cleanups in parallel
		await Promise.allSettled(cleanupTasks); */

		if (files.length === 0) {
			logger.warn('mergeFilesIntoZipUniqueId: All selected files have expired');
			return res.status(410).json({ message: 'All selected files have expired' });
		}
		const prefix = mergeFileName ? `${sanitizeFilename(mergeFileName)}` : '';
		// Prepare zip archive
		const zipFileId = `${prefix}_openbeam_zip_${generateId()}`;
		const zipFilename = `${zipFileId}.zip`;
		const zipFilePath = path.join(UPLOAD_DIR, zipFilename);

		const archive = archiver('zip', { zlib: { level: 9 } });
		const output = fs.createWriteStream(zipFilePath);

		// Pipe archive to file
		archive.pipe(output);

		// Add each file to the archive
		for (const file of files) {
			if (fs.existsSync(file.filePath)) {
				archive.file(file.filePath, { name: file.filename });
			} else {
				logger.warn(`File not found on disk: ${file.filePath}`);
			}
		}

		await archive.finalize();

		// Wait for zip to finish writing
		await new Promise((resolve, reject) => {
			output.on('close', resolve);
			output.on('error', reject);
		});

		// Remove original files from collection and disk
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

		// Clear Redis lock after merge
		await redis.del(zipLockKey);

		// Hash password if provided
		const hashedPassword = password ? bcrypt.hashSync(password, bcrypt.genSaltSync(10)) : '';

		// Calculate zip size
		let zipSize = 0;
		try {
			const stat = await fs.promises.stat(zipFilePath);
			zipSize = stat.size;
		} catch (e) {
			logger.error('Failed to stat zip file: ' + e.message);
		}

		// Create new File collection entry for the zip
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
		/* const requestedSlug = normalizeCustomLink(req.body.customLink);
		let customLink = null;
		if (requestedSlug) {
			const exists = await File.findOne({ customLink: requestedSlug }).select('_id').lean();
			if (!exists) customLink = requestedSlug;
		} */
		const newFile = await File.create({
			fileId: zipFileId,
			uploadedBy: uploadedBy || '',
			filename: zipFilename,
			filePath: zipFilePath,
			size: zipSize,
			shareUrl: `${process.env.CLIENT_URL}/d/${zipFileId}`,
			/* shareUrl: customLink
				? `${process.env.CLIENT_URL}/c/${customLink}`
				: `${process.env.CLIENT_URL}/d/${zipFileId}`, */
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
			
			// ...(customLink ? { customLink } : {}),
		});
		// Email notifications
		if (sendingEmails?.length > 0) {
			try {
				const { branding, emailTemplate } = await getSettingsFull();
				const { downloadNotificationEmail } = emailTemplate;
				const sendTasks = sendingEmails.map(email => {
					const data = {
						filename: zipFilename,
						link: `${process.env.CLIENT_URL}/d/${zipFileId}`,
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
		if(!userId) return res.status(400).json({ message: 'userId is required' });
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
		// Find all files by IDs
		const files = await File.find({ fileId: { $in: fileIds }, userId: { $in: [userId] }});
		if (!files || files.length <= 0) {
			return res.status(404).json({ message: 'No files found for provided IDs' });
		}

		// Filter out expired files
		const now = new Date();
		// const validFiles = [];
		/* for (const file of files) {
			if (file.expiresAt && new Date(file.expiresAt) < now) {
				try {
					// Remove expired file from DB
					await File.deleteOne({ _id: file._id });

					// Remove from local storage if exists
					
					if (await fsExtra.pathExists(file.filePath)) {
						await fsExtra.remove(file.filePath);
					}

					logger.info(`Removed expired file: ${file.filename}`);
				} catch (err) {
					logger.error(`Failed to remove expired file: ${file.filename} - ${err.message}`);
				}
			} else {
				validFiles.push(file);
			}
		} */

		if (files.length === 0) {
			return res.status(400).json({ message: 'All selected files have expired' });
		}
		const prefix = mergeFileName ? `${sanitizeFilename(mergeFileName)}` : '';
		// Prepare zip archive
		const zipFileId = `${prefix}_openbeam_zip_${generateId()}`;
		const zipFilename = `${zipFileId}.zip`;
		const zipFilePath = path.join(UPLOAD_DIR, zipFilename);

		const archive = archiver('zip', { zlib: { level: 9 } });
		const output = fs.createWriteStream(zipFilePath);

		// Pipe archive to file
		archive.pipe(output);

		// Add each file to the archive
		for (const file of files) {
			if (fs.existsSync(file.filePath)) {
				archive.file(file.filePath, { name: file.filename });
			} else {
				logger.warn(`File not found on disk: ${file.filePath}`);
			}
		}

		await archive.finalize();

		// Wait for zip to finish writing
		await new Promise((resolve, reject) => {
			output.on('close', resolve);
			output.on('error', reject);
		});

		// Remove original files from collection and disk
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

		// Hash password if provided
		const hashedPassword = password ? bcrypt.hashSync(password, bcrypt.genSaltSync(10)) : '';

		// Calculate zip size
		let zipSize = 0;
		try {
			const stat = await fs.promises.stat(zipFilePath);
			zipSize = stat.size;
		} catch (e) {
			logger.error('Failed to stat zip file: ' + e.message);
		}

		// Create new File collection entry for the zip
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
		/* const requestedSlug = normalizeCustomLink(req.body.customLink);
		let customLink = null;
		if (requestedSlug) {
			const exists = await File.findOne({ customLink: requestedSlug }).select('_id').lean();
			if (!exists) customLink = requestedSlug;
		}
		console.log('customLink:', customLink); */
		const newFile = await File.create({
			fileId: zipFileId,
			filename: zipFilename,
			filePath: zipFilePath,
			uploadedBy: uploadedBy || '',
			size: zipSize,
			shareUrl: `${process.env.CLIENT_URL}/d/${zipFileId}`,
			/* shareUrl: customLink
				? `${process.env.CLIENT_URL}/c/${customLink}`
				: `${process.env.CLIENT_URL}/d/${zipFileId}`,
			...(customLink ? { customLink } : {}), */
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

		if (sendingEmails?.length > 0) {
			try {
				const { branding, emailTemplate } = await getSettingsFull();
				const { downloadNotificationEmail } = emailTemplate;
				const sendTasks = sendingEmails.map(email => {
					const data = {
						filename: zipFilename,
						link: `${process.env.CLIENT_URL}/d/${zipFileId}`,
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
		return res.status(200).json({
			success: true,
			message:`${files.length} Files Merged successfully`,
			fileId: newFile.fileId, downloadUrl: newFile.shareUrl});

	}catch(err){
		logger.error('mergeFilesIntoZip error: ' + err.message);
		return res.status(500).json({ message: 'Internal server error' });
	}
};

// Discard all uploaded chunks for a fileId
export const cancelUpload = async (req, res) => {
	try {
		const fileId = req.body?.fileId || req.query?.fileId;
		console.log('Cancelling upload for fileId:', fileId);
		if (!fileId) return res.status(400).json({ message: 'fileId is required' });
		const chunkDir = path.join(UPLOAD_DIR, fileId);
		const exists = await fsExtra.pathExists(chunkDir);

		if (!exists) {
			// Nothing to remove; treat as success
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
		logger.info(`[DELETE][UNIQUE] File record deleted: ${fileId} (uniqueId: ${uniqueId})`);
		if (!filetoDelte) {
			return res.status(404).json({ message: 'File not found' });
		}
		if(await fsExtra.pathExists(filetoDelte.filePath)){
			await fsExtra.remove(filetoDelte.filePath);
		}
		const cachedRecentFiles = await redis.get(`recent_uploads:${filetoDelte.uniqueId}`);
		if (cachedRecentFiles) {
			const recentFiles = JSON.parse(cachedRecentFiles);
			const updatedRecentFiles = recentFiles.filter(f => f.fileId !== fileId);
			if(updatedRecentFiles.length > 0){
				await redis.set(`recent_uploads:${filetoDelte.uniqueId}`, JSON.stringify(updatedRecentFiles), 'EX', 60 * 60);
			}else{
				await redis.del(`recent_uploads:${filetoDelte.uniqueId}`);
			}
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
		const fileId = req.params.id;
		const uniqueId = req.query.uniqueId;
		if(!fileId) return res.status(404).json({ message: 'File not found' });
		let file = await File.findOneAndDelete({fileId,userId});
		if(!file){
			file = await File.findOneAndDelete({fileId,fileType:"file"});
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
		const cachedRecentFiles = await redis.get(`recent_uploads:${file.userId || file.uniqueId}`);
		if (cachedRecentFiles) {
			const recentFiles = JSON.parse(cachedRecentFiles);
			logger.info(`Updating recent uploads cache for userId: ${file.userId} after deletion of fileId: ${fileId}`,recentFiles);
			const updatedRecentFiles = recentFiles.filter(f => f.fileId !== fileId);
			if(updatedRecentFiles.length > 0){
				await redis.set(`recent_uploads:${file.userId}`, JSON.stringify(updatedRecentFiles), 'EX', 60 * 60);
			}else{
				await redis.del(`recent_uploads:${file.userId}`);
			}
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

	// Find and delete all files with the given IDs
	for (const path of filesPaths) {
		if (path && await fsExtra.pathExists(path)) {
			await fsExtra.remove(path);
		}
	}
	logger.info(`[BULK DELETE] User with uniqueId ${uniqueId} deleted files: ${ids.join(',')}`);
	await File.deleteMany({ fileId: { $in: ids }, uniqueId: { $in: [uniqueId] } });
	const cachedRecentFiles = await redis.get(`recent_uploads:${uniqueId}`);
	if (cachedRecentFiles) {
		const recentFiles = JSON.parse(cachedRecentFiles);
		const updatedRecentFiles = recentFiles.filter(file => !ids.includes(file.fileId));
		if(updatedRecentFiles.length > 0){
			await redis.set(`recent_uploads:${uniqueId}`, JSON.stringify(updatedRecentFiles), 'EX', 60 * 60);
		}else{
			await redis.del(`recent_uploads:${uniqueId}`);
		}
	}
	res.status(200).json({ message: 'Files deleted successfully',ids });
}


export const deleteBulk = async (req, res) => {
	const userId = req.user.id;
	const { ids } = req.body;
	if (!Array.isArray(ids) || ids.length === 0) {
		return res.status(400).json({ error: 'No file IDs provided.' });
	}
	const filesPaths = await Promise.all(
		ids.map(async (id) => {
			const file = await File.findOne({fileId:id,userId});
			return file?.filePath || null;
		})
	);

	await Promise.all(
		filesPaths.filter(Boolean).map((filePath) => fsExtra.remove(filePath))
	);

	// Find and delete all files with the given IDs
	for (const path of filesPaths) {
		if (path && await fsExtra.pathExists(path)) {
			await fsExtra.remove(path);
		}
	}
	await File.deleteMany({ fileId: { $in: ids }, userId: { $in: [userId] } });
	const cachedRecentFiles = await redis.get(`recent_uploads:${userId}`);
	if (cachedRecentFiles) {
		const recentFiles = JSON.parse(cachedRecentFiles);
		const updatedRecentFiles = recentFiles.filter(file => !ids.includes(file.fileId));
		if(updatedRecentFiles.length > 0){
			await redis.set(`recent_uploads:${userId}`, JSON.stringify(updatedRecentFiles), 'EX', 60 * 60);
		}else{
			await redis.del(`recent_uploads:${userId}`);
		}
	}
	res.status(200).json({ message: 'Files deleted successfully',ids });
};

export const downloadFile = async (req, res) => {
	const { id:fileId } = req.params;
	const fileRecord = await File.findOne({ fileId });
	if (!fileRecord) return res.status(404).json({ message: 'File not found' });

	// expiry/smart-expiry checks...
	// ...existing checks...

	const filePath = fileRecord.filePath;
	res.setHeader('Content-Disposition', `attachment; filename="${fileRecord.filename}"`);
	res.setHeader('Content-Type', 'application/octet-stream');
	if (fileRecord.encrypted) {
		// signal client to decrypt with its key (end-to-end)
		res.setHeader('X-Encrypted', '1');
		if (fileRecord.originalSize) res.setHeader('X-Original-Size', String(fileRecord.originalSize));
	}
	return fs.createReadStream(filePath).pipe(res);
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
    const share = await File.findOne({ fileId: id }).populate('brandingPreset','primaryColor backgroundStart backgroundEnd textColor logoUrl backgroundUrl');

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
	const file = await File.findOne({ fileId: id });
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
	const files = await File.find({userId, dropzoneFile: true}).sort({createdAt:-1});
	return res.status(200).json({success:true,message:"Files fetched successfully!", files});
}

export const getUsersShareFiles = async(req,res)=>{
	   

	const {
		page = 1,
		limit = 10,
		keyword,
		sortBy = 'createdAt',
		sortDirection = 'desc',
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
		userId:req.user.id
	};
	if (sortBy) {
		sort[sortBy] = sortDirection === 'asc' ? 1 : -1;
	}
	if (keyword && keyword?.trim()) {
		const currentKeyword = keyword.trim();
		filter.$or = [
			{ filename: { $regex: currentKeyword, $options: 'i' } },
			{ 'userId.email': { $regex: currentKeyword, $options: 'i' } },
			{
				$expr: {
					$regexMatch: {
						input: { $toString: "$size" },
						regex: currentKeyword,
						options: "i"
					}
				}
			}
		];
	}
	if (fileType && fileType !== 'all') {
		filter.fileType = { $regex: `^${fileType}`, $options: 'i' }; // allows partial matches like "image/"
	}

	// Redis cache key (include filters for uniqueness)
	const cacheKey = `user_share_files:${req.user.id}:${pageInt}:${limitInt}:${sortBy}:${sortDirection}:${keyword || ''}:${fileType || ''}:${dateRangeStart || ''}:${dateRangeEnd || ''}:${sizeRangeMin || ''}:${sizeRangeMax || ''}`;
	let files = null;
	let total = null;
	const cached = await redis.get(cacheKey);
	if (cached) {
		try {
			const parsed = JSON.parse(cached);
			files = parsed.files;
			total = parsed.total;
		} catch (e) {
			files = null;
			total = null;
		}
	}
	if (!files || total === null) {
		const result = await Promise.all([
			File.find(filter)
				.sort(sort)
				.skip((pageInt - 1) * limitInt)
				.limit(limitInt)
				.populate('userId'),
			File.countDocuments(filter)
		]);
		files = result[0];
		total = result[1];
		await redis.set(cacheKey, JSON.stringify({ files, total }), 'EX', 60);
	}
	res.status(200).json({
		success: true,
		message: "Files fetched successfully",
		files,
		pagination: {
			total,
			page:pageInt,
			limit:limitInt,
			totalPages: Math.ceil(total / limitInt),
		},
	});
}

export const getRecentUploadsByUniqueId = async (req, res) => {
    const { uniqueId } = req.query;

    if (!uniqueId) {
        return res.status(400).json({
            success: false,
            message: 'Unique ID is required'
        });
    }

    const cacheKey = `recent_uploads:${uniqueId}`;

    try {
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
            fileType: "file"
        })
        .sort({ createdAt: -1 })
        .limit(10);

        if (files.length > 0) {
            await redis.set(cacheKey, JSON.stringify(files), 'EX', 60);
        }

        return res.status(200).json({
            success: true,
            files,
            source: 'db'
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: 'Server error'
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

        // 🔹 Try cache first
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

        // 🔹 Fetch from DB
        const files = await File.find({
            userId,
            fileType: "file"
        })
        .sort({ createdAt: -1 })
        .limit(10);

        logger.info(`Queried recent uploads for userId ${userId} from DB - ${files.length} files`);

        // 🔹 Cache result
        if (files.length > 0) {
            await redis.set(cacheKey, JSON.stringify(files), 'EX', 60);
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
	const { id } = req.params; // fileId
	if(!id) return res.status(400).json({ message: 'Missing id' });
	const file = await File.findOne({ fileId: id, userId});
	if(!file) return res.status(404).json({ message: 'File not found' });

	// Optional ownership check (only if authenticated user present)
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
			// Normalize values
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

	// Immediate enforcement checks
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

