import path from 'path';
import File from '../models/File.model.js';
import fsExtra from 'fs-extra';
import { UPLOAD_DIR } from '../lib/multer.utils.js';
import User from '../models/user.model.js';
import archiver from 'archiver';
import { sendEmail } from '../lib/email.controller.js';
import bcrypt from 'bcryptjs';
import fs, { createReadStream } from 'fs';
import { promises as prm } from 'fs';
import { createDecipheriv } from 'crypto';
import { hashFileStream } from '../lib/crypto.utils.js';
import { fillTemplate, generateId, getExpiresTime, getSettingsFull, sanitizePath } from '../lib/other.utils.js';
import logger from '../lib/winston.utils.js';


const { ensureDir, writeFile, readdir, createWriteStream, readFile, remove } = fsExtra;
const ENCRYPTION_KEY = Buffer.from(process.env.ENCRYPTION_KEY, 'hex'); // Must be 32 bytes
const IV_LENGTH = 16;

/* const cleanupChunks = async (fileId) => {
    const chunkDir = path.join(UPLOAD_DIR, fileId);
    try {
        if (await fsExtra.pathExists(chunkDir)) {
            await fsExtra.remove(chunkDir);
            logger.info(`Cleaned up chunks for fileId: ${fileId}`);
        }
    } catch (err) {
        logger.error(`Failed to cleanup chunks for fileId: ${fileId}: ${err.message}`);
        throw new Error('Cleanup failed');
    }
}; */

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
export const uploadChunk = async (req, res) => {
	const fileId = req.headers['file-id'];
	const chunkNumber = req.headers['chunk-number'];
	const canceled = req.headers['x-cancel'] === 'true';

	const chunkDir = path.join(UPLOAD_DIR, fileId);

	if (canceled) {
		await cleanupChunks(fileId);
		return res.sendStatus(200);
	}

	await ensureDir(chunkDir);
	const chunkPath = path.join(chunkDir, chunkNumber);

	await writeFile(chunkPath, req.file.buffer);
	res.sendStatus(200);
};
/* 


/**
 * ✅ Upload a single chunk (stream directly to disk, no Multer)
 */
/* export const uploadChunk = async (req, res) => {
    const fileId = req.headers['file-id'];
    const chunkNumber = req.headers['chunk-number'];
    const canceled = req.headers['x-cancel'] === 'true';

    if (!fileId || !chunkNumber) {
        return res.status(400).json({ success: false, message: 'Missing fileId or chunkNumber' });
    }

    const chunkDir = path.join(UPLOAD_DIR, fileId);

    if (canceled) {
        await cleanupChunks(fileId);
        return res.sendStatus(200);
    }

    await ensureDir(chunkDir);
    const chunkPath = path.join(chunkDir, chunkNumber);

    const writeStream = fs.createWriteStream(chunkPath);
    req.pipe(writeStream);

    writeStream.on('finish', () => res.sendStatus(200));
    writeStream.on('error', (err) => {
        logger.error(`Chunk write error: ${err.message}`);
        res.status(500).json({ success: false, message: 'Failed to write chunk' });
    });
}; */

/**
 * ✅ Merge chunks into final file (safe for 50GB+)
 */
/* export const mergeChunks = async (req, res) => {
    const { fileId, filename, size, userId, uniqueId, encrypted, requiredAccess, sendingEmail, canceled } = req.body;
    const chunkDir = path.join(UPLOAD_DIR, fileId);

    if (!fileId || !filename) {
        return res.status(400).json({ success: false, message: 'Missing fileId or filename' });
    }

    if (global.__activeMerges == null) global.__activeMerges = new Set();
    if (global.__activeMerges.has(fileId)) {
        return res.status(409).json({ success: false, message: 'Merge already running' });
    }
    global.__activeMerges.add(fileId);

    if (canceled) {
        await cleanupChunks(fileId);
        global.__activeMerges.delete(fileId);
        return res.status(200).json({ fileUrl: '', fileId: '' });
    }

    const finalFilename = `${Date.now()}-${filename}`;
    const finalFilePath = path.join(UPLOAD_DIR, finalFilename);

    // Ensure chunks sorted numerically
    const chunkFiles = (await readdir(chunkDir)).sort((a, b) => Number(a) - Number(b));

    const writeStream = fs.createWriteStream(finalFilePath);
    let mergeError = null;

    try {
        for (const chunk of chunkFiles) {
            const chunkPath = path.join(chunkDir, chunk);

            // Stream each chunk sequentially into the final file
            await new Promise((resolve, reject) => {
                const readStream = fs.createReadStream(chunkPath);
                readStream.on('error', reject);
                readStream.on('end', resolve);
                readStream.pipe(writeStream, { end: false });
            });

            if (mergeError) break;
        }

        await new Promise((resolve, reject) => {
            writeStream.on('error', reject);
            writeStream.end(resolve);
        });
    } catch (e) {
        writeStream.destroy();
        global.__activeMerges.delete(fileId);
        return res.status(500).json({ success: false, message: 'Merge failed', error: e.message });
    }

    if (mergeError) {
        writeStream.destroy();
        global.__activeMerges.delete(fileId);
        return res.status(500).json({ success: false, message: 'Merge failed', error: mergeError.message });
    }

    // Cleanup chunks after merge
    await remove(chunkDir);
    global.__activeMerges.delete(fileId);

    // ✅ Integrity hash
    let contentHash;
    try {
        contentHash = await hashFileStream(fs.createReadStream(finalFilePath));
    } catch (err) {
        logger.error('Failed to hash file: ' + err.message);
    }

    // Expiry + Password
    const expireTime = getExpiresTime(req.body.expiresAt || '60m');
    if (req.body.unlockTime) {
        if (expireTime && new Date(req.body.unlockTime) > new Date(expireTime)) {
            return res.status(400).json({ error: 'Unlock time cannot be after expiration time' });
        }
    }
    const hashedPassword = req.body.password
        ? bcrypt.hashSync(req.body.password, bcrypt.genSaltSync(10))
        : '';

    // Verify actual file size
    let actualSize = size;
    try {
        const stat = await fsExtra.stat(finalFilePath);
        actualSize = stat.size;
        if (size && size !== actualSize) {
            logger.warn(`Size mismatch: reported=${size} actual=${actualSize} file=${finalFilename}`);
        }
    } catch (e) {
        logger.error('Failed to stat merged file: ' + e.message);
    }

    // ✅ Save file record in DB
    const fileRecordPayload = {
        fileId,
        uploadedBy: req.body.uploadedBy || '',
        filename: finalFilename,
        filePath: finalFilePath,
        size: actualSize,
        shareUrl: `${process.env.CLIENT_URL}/d/${fileId}`,
        fileUrl: `${process.env.API_URL}/api/files/${path.basename(finalFilePath)}`,
        downloadCount: 0,
        encrypted: encrypted ?? false,
        password: hashedPassword,
        userId: userId || null,
        uniqueId: uniqueId || null,
        note: req.body.note || '',
        sendingEmail: sendingEmail && sendingEmail.length > 0 ? sendingEmail : [],
        uploadedAt: req.body.createdAt ? new Date(req.body.createdAt) : new Date(),
        expiresAt: expireTime,
        isLocked: req.body.isLocked || false,
        unlockTime: req.body.unlockTime || null,
        fileType: 'file',
        contentHash,
        deleteAfterDownload: req.body.deleteAfterDownload || false,
        inactivityDays: req.body.inactivityDays ?? null,
        autoExtend: req.body.autoExtend || false,
        autoExtendThreshold: req.body.autoExtendThreshold || 5,
        autoExtendBy: req.body.autoExtendBy || '1d',
        lastAccessAt: new Date(),
        deleteAfterFirstView: req.body.deleteAfterFirstView || false,
        maxAccesses: req.body.maxAccesses ?? null,
        requiredAccess: userId ? requiredAccess || false : false,
    };

    const fileRecord = await File.create(fileRecordPayload);

    // Update user storage
    if (userId) {
        try {
            const user = await User.findById(userId);
            if (user) {
                user.currentUploadedSize += actualSize;
                user.totalUploads += 1;
                await user.save();
            }
        } catch (err) {
            logger.error('Error updating user: ' + err.message);
        }
    }

    // Email notifications (uploader + recipients)
    if (req.body.uploadedBy || (sendingEmail && sendingEmail.length > 0)) {
        const { branding, emailTemplate } = await getSettingsFull();
        const { downloadNotificationEmail } = emailTemplate;

        const data = {
            filename: `${fileRecord.filename}`,
            link: `${process.env.CLIENT_URL}/d/${fileId}`,
            note: `${fileRecord.note}`,
            copyright: `${branding.copyright}`,
        };
        const template = fillTemplate(downloadNotificationEmail, data);

        if (req.body.uploadedBy) {
            try {
                sendEmail(req.body.uploadedBy, 'Your file is ready', '', template);
            } catch (err) {
                logger.error('Error sending email to uploader: ' + err.message);
            }
        }

        if (sendingEmail && sendingEmail.length > 0) {
            await Promise.all(
                sendingEmail.map(async (email) => {
                    try {
                        sendEmail(email, `${req.body.uploadedBy} has shared a file with you`, '', template);
                    } catch (err) {
                        logger.error('Error sending email to recipient: ' + err.message);
                    }
                })
            );
        }
    }

    res.status(200).json({
        fileUrl: fileRecord.fileUrl,
        fileId: fileRecord.fileId,
        filePath: finalFilePath,
        downloadUrl: fileRecord.shareUrl,
    });
}; */

export const mergeChunks = async (req, res) => {
    const { fileId, filename, size, userId,uniqueId, encrypted,requiredAccess, sendingEmail, canceled } = req.body;
    const chunkDir = path.join(UPLOAD_DIR, fileId);
    if (global.__activeMerges == null) global.__activeMerges = new Set();
    if (global.__activeMerges.has(fileId)) {
        return res.status(409).json({ success:false, message: 'Merge already running' });
    }
    global.__activeMerges.add(fileId);

    if (canceled) {
        await cleanupChunks(fileId);
        return res.status(200).json({ fileUrl: '', fileId: '' });
    }

    const finalFilename = `${Date.now()}-${filename}`;
    const finalFilePath = path.join(UPLOAD_DIR, finalFilename);
    const chunkFiles = (await readdir(chunkDir)).sort((a, b) => Number(a) - Number(b));

    const writeStream = createWriteStream(finalFilePath);
    writeStream.setMaxListeners(0);
    let mergeError = null;
    try {
        for (const chunk of chunkFiles) {
            const chunkPath = path.join(chunkDir, chunk);
            await new Promise((resolve, reject) => {
                const readStream = fs.createReadStream(chunkPath);
                readStream.on('error', err => {
                    logger.error('Chunk read error: ' + err.message);
                    mergeError = err;
                    reject(err);
                });
                readStream.on('end', resolve);
                readStream.pipe(writeStream, { end: false });
            });
            if (mergeError) break;
        }
        await new Promise((resolve, reject) => {
            writeStream.on('error', err => {
                logger.error('Write stream error: ' + err.message);
                mergeError = err;
                reject(err);
            });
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

    await remove(chunkDir);
    global.__activeMerges.delete(fileId);

    // Hash file for integrity (post-merge, pre-encryption to reflect original content)
    let contentHash;
    try {
        contentHash = await hashFileStream(createReadStream(finalFilePath));
    } catch (err){
        logger.error('Failed to hash file: '+ err.message);
    }
    const expiresAt = getExpiresTime(req.body.expiresAt);
    const hashedPassword = req.body.password
        ? bcrypt.hashSync(req.body.password, bcrypt.genSaltSync(10))
        : '';

    // Stat actual file size on disk to avoid trusting client-reported size
    let actualSize = size;
    try {
        const stat = await fsExtra.stat(finalFilePath);
        actualSize = stat.size;
        if (size && size !== actualSize) {
            logger.warn(`Size mismatch (single file): reported=${size} actual=${actualSize} file=${finalFilename}`);
        }
    } catch (e) {
        logger.error('Failed to stat merged file: ' + e.message);
    }

    const {
        deleteAfterDownload = false,
        inactivityDays = null,
        autoExtend = false,
        autoExtendThreshold = 5,
        autoExtendBy = '1d',
        deleteAfterFirstView = false,
        maxAccesses = null
    } = req.body || {};

    const fileRecordPayload = {
        fileId,
		uploadedBy: req.body.uploadedBy || '',
        filename: finalFilename,
        filePath: finalFilePath,
        size: actualSize,
        shareUrl: `${process.env.CLIENT_URL}/d/${fileId}`,
        fileUrl: `${process.env.API_URL}/api/files/${path.basename(finalFilePath)}`,
        downloadCount: 0,
        encrypted: encrypted ?? false,
        password: hashedPassword,
        userId: userId || null,
		uniqueId: uniqueId || null,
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
    };

    const fileRecord = await File.create(fileRecordPayload);

    if (userId) {
        try {
            const user = await User.findById(userId);
            if (user) {
                user.currentUploadedSize += size;
                user.totalUploads += 1;
                await user.save();
            }
        } catch (err) {
            logger.error('Error updating user:' + err.message);
        }
    }
	if(req.body.uploadedBy){
		const{branding,emailTemplate} = await getSettingsFull();
        const{downloadNotificationEmail} = emailTemplate;
		try {
			const data = {
				filename: `${fileRecord.filename}`,
				link: `${process.env.CLIENT_URL}/d/${fileId}`,
				note: `${fileRecord.note}`,
				copyright: `${branding.copyright}`,
			};
			const template = fillTemplate(downloadNotificationEmail, data);
			sendEmail(req.body.uploadedBy, 'Your file is ready', '', template);
		} catch (err) {
			logger.error('Error sending email:' + err.message);
		}
	}

    if (sendingEmail) {
        const{branding,emailTemplate} = await getSettingsFull();
        const{downloadNotificationEmail} = emailTemplate;
        const sendingEmailPromise = sendingEmail.map(async (email) => {
            try {
                const data = {
                    filename: `${fileRecord.filename}`,
                    link: `${process.env.CLIENT_URL}/d/${fileId}`,
                    note: `${fileRecord.note}`,
                    copyright: `${branding.copyright}`,
                };
                const template = fillTemplate(downloadNotificationEmail, data);
                sendEmail(email, `${req.body.uploadedBy} has Shared a file with You`, '', template);
            } catch (err) {
                logger.error('Error sending email:' + err.message);
            }
        })
        Promise.all(sendingEmailPromise);
    }

    res.status(200).json({
        fileUrl: fileRecord.fileUrl,
        fileId: fileRecord.fileId,
        filePath: finalFilePath,
        downloadUrl: fileRecord.shareUrl,
    });
};


/* Folder Uploading..... */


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
					logger.info(`🧹 Removed chunk folder: ${fullPath}`);
				} else {
					// Recurse into subdirectories
					await removeChunkDirsRecursively(fullPath);
				}
			}
		}
	};

	try {
		await removeChunkDirsRecursively(parentDir);
		logger.info(`✅ All chunk folders cleaned under: ${parentDir}`);
	} catch (err) {
		throw new Error(`❌ Cleanup failed for folder: ${folderId}`);
	}
};

export const uploadFolderChunk = async (req, res) => {
	const fileId = req.headers['file-id'];
	const chunkNumber = req.headers['chunk-number'];
	const filePath = req.headers['file-path'];
	const canceled = req.headers['x-cancel'] === 'true';

	if (!fileId || !chunkNumber || !filePath) {
		logger.warn(`❌ Missing required headers: ${JSON.stringify({ fileId, chunkNumber, filePath })}`);
		return res.status(400).json({ error: 'Missing required headers' });
	}

	const safePath = sanitizePath(filePath);
	const chunkDir = path.join(UPLOAD_DIR, fileId, safePath + '_chunks');
	const chunkPath = path.join(chunkDir, chunkNumber);

	if (canceled) {
		await fsExtra.remove(path.join(UPLOAD_DIR, fileId));
		logger.error(`🛑 Upload cancelled for folder: ${fileId}`);
		return res.sendStatus(200);
	}

	try {
		if (!req.file || !req.file.buffer) {
			logger.error('❌ req.file or req.file.buffer missing');
			return res.status(400).json({ error: 'Missing chunk data' });
		}

		await fsExtra.ensureDir(chunkDir);
		await fs.promises.writeFile(chunkPath, req.file.buffer);

		logger.info(`✅ Chunk saved: ${chunkPath}`);
		res.sendStatus(200);
	} catch (err) {
		logger.error(`❌ Failed to save chunk: ${chunkPath}`);
		res.status(500).json({ error: 'Failed to save chunk' });
	}
};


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
		logger.info(`📁 Merging folder chunks for folder: ${uniqueId}`);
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
					user.currentUploadedSize += size || 0;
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
		const folder = await File.deleteMany({ fileId: { $in: [folderId] } });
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
			const { folderPath, filename, originalName = filename } = fileMeta;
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
			totalFolderSize: totalSize, // ✅ New field added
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

	res.status(200).json({
		success: true,
		message: 'All folders fetched successfully',
		folders: response
	});
};


export const deleteFolderBullkUnique = async (req, res) => {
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
	res.status(200).json({ success: true, message: 'Folders deleted successfully', folderIds });
};
export const deleteFolderBullk = async (req, res) => {
	const userId = req.user.id;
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
	await File.deleteMany({ fileId: { $in: folderIds }, userId: { $in: [userId] } });
	res.status(200).json({ success: true, message: 'Folders deleted successfully', folderIds });
};

export const deleteFolderByUniqueId = async (req, res) => {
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
	res.status(200).json({
		success: true,
		message: 'Folder deleted successfully',
		folderId
	});
};
export const deleteFolderById = async (req, res) => {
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
	res.status(200).json({
		success: true,
		message: 'Folder deleted successfully',
		folderId
	});
};





export const mergeFilesIntoZip = async (req, res) => {
    const {
        fileIds,
        userId,
        note,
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
	if(!userId || !req.user) return res.status(400).json({ error: 'userId is required' });
    if (!fileIds || !Array.isArray(fileIds) || fileIds.length === 0) {
        return res.status(400).json({ error: 'fileIds array required' });
    }

    try {
        // Find all files by IDs
        /* const files = await File.find({ fileId: { $in: fileIds } });
        if (!files || files.length === 0) {
            return res.status(404).json({ error: 'No files found for provided IDs' });
        } */
		// Find all files by IDs
		const files = await File.find({ fileId: { $in: fileIds } });
		if (!files || files.length <= 0) {
			return res.status(404).json({ error: 'No files found for provided IDs' });
		}

		// Filter out expired files
		const now = new Date();
		const validFiles = [];
		for (const file of files) {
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
		}

		if (validFiles.length === 0) {
			return res.status(400).json({ error: 'All selected files have expired' });
		}

        // Prepare zip archive
        const zipFileId = `zip_${generateId()}`;
        const zipFilename = `${zipFileId}.zip`;
        const zipFilePath = path.join(UPLOAD_DIR, zipFilename);

        const archive = archiver('zip', { zlib: { level: 9 } });
        const output = fs.createWriteStream(zipFilePath);

        // Pipe archive to file
        archive.pipe(output);

        // Add each file to the archive
        for (const file of validFiles) {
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
        for (const file of validFiles) {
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
		
        const newFile = await File.create({
            fileId: zipFileId,
            filename: zipFilename,
            filePath: zipFilePath,
            size: zipSize,
            shareUrl: `${process.env.CLIENT_URL}/d/${zipFileId}`,
            fileUrl: `${process.env.API_URL}/api/files/${path.basename(zipFilePath)}`,
            downloadCount: 0,
            encrypted: !!isEncrypted,
            password: hashedPassword,
            userId: userId || req.user.id,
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
			message:'Files merged successfully',
            fileId: newFile.fileId,
            downloadUrl: newFile.shareUrl,
            filePath: zipFilePath,
        });
    } catch (err) {
        logger.error('mergeFilesIntoZip error: ' + err.message);
        res.status(500).json({ success:false,message: 'Failed to merge files into zip' });
    }
};

export const cancelUpload = async (req, res) => {
    const { fileId } = req.body;

    if (!fileId) {
        return res.status(400).json({ error: 'fileId is required' });
    }
    
    const chunkDir = path.join(UPLOAD_DIR, fileId);

	// Use fs.stat to check existence instead of fs.access with a callback
	await prm.stat(chunkDir); // ✅ Checks if directory exists

	// Remove the chunk directory and its contents
	await prm.rm(chunkDir, { recursive: true, force: true });
	await File.findOneAndDelete({fileId:fileId});
	return res.status(200).json({ message: 'Upload canceled and chunks deleted' });
};

export const deleteFileByUniqueId = async (req, res) => {
	const fileId = req.params.id;
	const uniqueId = req.query.uniqueId;
	const filetoDelte = await File.findOneAndDelete({uniqueId,fileId});
	logger.info(`[DELETE][UNIQUE] File record deleted: ${fileId} (uniqueId: ${uniqueId})`);
	if (!filetoDelte) {
		return res.status(404).json({ message: 'File not found' });
	}
	if(fsExtra.pathExists(filetoDelte.filePath)){
		await fsExtra.remove(filetoDelte.filePath);
	}
	return res.status(200).json({ message: 'File deleted successfully' ,fileId});
}


export const deleteFile = async (req, res) => {
	const fileId = req.params.id;
	logger.info("Deleting file:", fileId);
	if(!fileId) return res.status(404).json({ message: 'File not found' });
	const file = await File.findOneAndDelete({fileId});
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
	await remove(file.filePath);
	res.status(200).json({ message: 'File deleted successfully',fileId });
}
export const deleteBulkByUniqueId = async(req,res)=>{
	const { ids, uniqueId } = req.body;

	if (!Array.isArray(ids) || ids.length === 0) {
		return res.status(400).json({ error: 'No file IDs provided.' });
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
	const deletedFiles = await File.deleteMany({ fileId: { $in: ids } ,uniqueId });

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
	const deletedFiles = await File.deleteMany({ fileId: { $in: ids } ,userId });

	res.status(200).json({ message: 'Files deleted successfully',ids });
};

export const downloadFile = async (req, res) => {
	const { id:fileId } = req.params;

	const fileRecord = await File.findOne({ fileId });
	if (!fileRecord) {
		return res.status(404).json({ message: 'File not found' });
	}
    // ✅ Check if file is expired
    if (fileRecord.expiresAt && new Date() > new Date(fileRecord.expiresAt)) {
        await fsExtra.remove(fileRecord.filePath)
        await File.deleteOne({ _id: fileRecord._id });
        return res.status(404).json({ message: 'File has expired and was removed' });
    }

	// Smart expiry: inactivity and auto-extend
	const nowDl = new Date();
	if(fileRecord.inactivityDays && fileRecord.lastAccessAt){
		const inactiveMs = nowDl - new Date(fileRecord.lastAccessAt);
		if(inactiveMs > fileRecord.inactivityDays * 24*60*60*1000){
			await fsExtra.remove(fileRecord.filePath);
			await File.deleteOne({ _id: fileRecord._id });
			return res.status(404).json({ message: 'File removed after inactivity' });
		}
	}
	if(fileRecord.autoExtend && fileRecord.expiresAt){
		const remainingMs = new Date(fileRecord.expiresAt) - nowDl;
		const totalLifetimeMs = (new Date(fileRecord.expiresAt) - new Date(fileRecord.uploadedAt));
		if(totalLifetimeMs>0 && remainingMs/ totalLifetimeMs < 0.25 && fileRecord.autoExtendedCount < 3){
			if((fileRecord.downloadCount + fileRecord.shareCount) >= fileRecord.autoExtendThreshold){
				try {
					const { getExpiresTime } = await import('../lib/other.utils.js');
					const newExpire = getExpiresTime(fileRecord.autoExtendBy);
					fileRecord.expiresAt = new Date(newExpire);
					fileRecord.autoExtendedCount += 1;
				} catch(e){ logger.warn('Auto-extend failed '+e.message); }
			}
		}
	}
	fileRecord.lastAccessAt = nowDl;
	if(fileRecord.maxAccesses && (fileRecord.downloadCount + fileRecord.shareCount) >= fileRecord.maxAccesses){
		try { await fsExtra.remove(fileRecord.filePath); } catch(e){ logger.warn('Failed remove after maxAccess download '+e.message); }
		await File.deleteOne({ _id: fileRecord._id });
		return res.status(410).json({ message: 'File removed after max accesses' });
	}
	const filePath = fileRecord.filePath;

	const fileStream = createReadStream(filePath, { start: 0 });

	let iv;
	let decipher;
	let decryptedStream;

	let hasReadIV = false;

	// Read the IV first (first 16 bytes of the file)
	fileStream.on('readable', () => {
		if (!hasReadIV) {
			const chunk = fileStream.read(IV_LENGTH);
			if (chunk) {
				iv = chunk;
				hasReadIV = true;

				decipher = createDecipheriv('aes-256-cbc', ENCRYPTION_KEY, iv);
				decryptedStream = fileStream.pipe(decipher);

				res.setHeader('Content-Disposition', `attachment; filename="${fileRecord.filename}"`);
				res.setHeader('Content-Type', 'application/octet-stream');

				decryptedStream.pipe(res);
			}
		}
	});

	fileStream.on('error', (err) => {
		logger.error('File stream error:' + err.message);
		res.status(500).json({ message: 'Error reading the file' });
	});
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
	// file.encrypted = false;
	// file.password = null;
	await file.save();
	res.status(200).json({success:true,message:"File decrypted successfully",data:{
		unlocked:true,
	}});
}

export const getShareFile = async (req, res) => {
    const { id } = req.params;
    const share = await File.findOne({ fileId: id });

    if (!share) {
        return res.status(404).json({ message: 'File not found' });
    }

    // ✅ Check if file is expired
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
		if(totalLifetimeMs>0 && remainingMs/ totalLifetimeMs < 0.25 && share.autoExtendedCount < 3){
			if((share.downloadCount + share.shareCount) >= share.autoExtendThreshold){
				try {
					const { getExpiresTime } = await import('../lib/other.utils.js');
					const newExpire = getExpiresTime(share.autoExtendBy);
					share.expiresAt = new Date(newExpire);
					share.autoExtendedCount += 1;
				} catch(e){ logger.warn('Auto-extend failed '+e.message); }
			}
		}
	}
	// Ephemeral: delete after first view
	if(share.deleteAfterFirstView){
		// Delete immediately after returning minimal metadata (respond then cleanup)
		const response = {...share.toObject()};
		try { await fsExtra.remove(share.filePath); } catch(e){ logger.warn('Fail remove ephemeral view '+e.message); }
		await File.deleteOne({ _id: share._id });
		return res.json(response);
	}
	// Increment share count & update last access
	share.shareCount++;
	share.lastAccessAt = nowShare;
	// Ephemeral: maxAccesses check (downloads + shares)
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
    // ✅ Check if file is expired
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

	// Size filter
	if (sizeRangeMin || sizeRangeMax) {
		filter.size = {};
		if (sizeRangeMin) filter.size.$gte = parseInt(sizeRangeMin);
		if (sizeRangeMax) filter.size.$lte = parseInt(sizeRangeMax);
	}

	// Date range filter
	if (dateRangeStart || dateRangeEnd) {
		filter.createdAt = {};
		if (dateRangeStart) filter.createdAt.$gte = new Date(dateRangeStart);
		if (dateRangeEnd) filter.createdAt.$lte = new Date(dateRangeEnd);
	}


	const skip = (pageInt - 1) * limitInt;
	const[files,total] = await Promise.all([
		File.find(filter)
		.sort(sort)
		.skip(skip)
		.limit(limitInt).populate('userId'),
		File.countDocuments(filter)
	])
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
export const getRecentUploadsByUniqueId = async(req,res)=>{
	const {uniqueId} = req.query;
	if(!uniqueId) return res.status(404).json({success:true, message: 'Unique ID is required' });
	const files = await File.find({uniqueId}).sort({createdAt:-1}).limit(20);
    res.status(200).json({success:true, files});
}
export const getRecentUploads = async(req,res)=>{
	const userId = req.user.id;
	
	if(!userId) return res.status(404).json({success:true, message: 'User ID is required' });
	const files = await File.find({userId}).sort({createdAt:-1}).limit(20);
    res.status(200).json({success:true, files});
}



// Update lifecycle / smart expiry settings for an existing file
export const updateFileLifecycle = async (req, res) => {
	try {
		const { id } = req.params; // fileId
		if(!id) return res.status(400).json({ message: 'Missing id' });
		const file = await File.findOne({ fileId: id });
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
			return res.status(400).json({ message: 'No lifecycle fields provided' });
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
		res.status(200).json({ success:true, deleted:false, file });
	} catch (e){
		logger.error('updateFileLifecycle error: '+e.message);
		res.status(500).json({ message:'Failed to update lifecycle', error:e.message });
	}
};


