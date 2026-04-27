
import { v4 as uuidv4 } from 'uuid';
import { sendEmail, trySendingEmail } from "../lib/email.controller.js";
import { generateOTP } from "../lib/utils/keepAlive.utils.js";
import File from "../models/File.model.js";
import mime from 'mime-types';
import fsExtra from 'fs-extra';
import { getExpiresTime, normalizeCustomLink, sanitizeFilename } from '../lib/other.utils.js';
import logger from '../lib/winston.utils.js';
import fs from 'fs';
import { createDecipheriv } from 'crypto';
import archiver from 'archiver';
import path from 'path';
import { UPLOAD_DIR } from '../middleware/uploader.middleware.js';
import { DownloadingLocation } from '../models/downloading-location.model.js';

const { remove } = fsExtra;
const ENCRYPTION_KEY = Buffer.from(process.env.ENCRYPTION_KEY, 'hex');


export const requestAccess = async(req,res)=>{
	const { id } = req.params;
	if(!id) return res.status(404).json({ message: 'Missing id' });

	const file = await File.findOne({ fileId: id }).select("userId filename").populate("userId","name email")
	if(!file) return res.status(404).json({ message: 'File not found' });

	// Check if the user has access
	if(!file.userId){
		return res.status(403).json({ message: 'Not allowed to access this file' });
	}
	if(!file.userId.email){
		return res.status(403).json({ message: 'Not allowed to access this file' });
	}

	// Generate and send OTP
	const otp = generateOTP(6);
	logger.info(`OTP sent: ${otp} on ${file.userId.email}`);

	const html = `
		<div style="font-family: Arial, sans-serif; color: #333; background: #f9fafb; padding: 20px;">
			<table width="100%" cellpadding="0" cellspacing="0" style="max-width: 600px; margin: auto; background: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 6px rgba(0,0,0,0.05);">
			<tr>
				<td style="padding: 20px; text-align: center; background: #4f46e5; color: #ffffff; font-size: 18px; font-weight: bold;">
				OpenBeam Security Verification
				</td>
			</tr>
			<tr>
				<td style="padding: 20px; font-size: 14px; line-height: 1.6; color: #333333;">
				<p>Hi <strong>${file.userId.name || 'User'}</strong>,</p>
				<p>Someone has requested access to your file: <strong>${file.filename}</strong>.</p>
				<p>If this was you, please verify the request using the OTP below. If not, you can safely ignore this email.</p>
				<div style="text-align: center; margin: 25px 0;">
					<span style="display: inline-block; font-size: 22px; font-weight: bold; letter-spacing: 4px; color: #4f46e5; padding: 12px 20px; border: 2px dashed #4f46e5; border-radius: 6px; background: #f3f4f6;">
					${otp}
					</span>
				</div>
				<p style="font-size: 13px; color: #666;">⚠️ For your security, never share your OTP with anyone.</p>
				<p>Thank you,<br/>The OpenBeam Team</p>
				</td>
			</tr>
			<tr>
				<td style="padding: 12px; text-align: center; font-size: 12px; color: #888; background: #f3f4f6;">
				&copy; ${new Date().getFullYear()} OpenBeam. All rights reserved.
				</td>
			</tr>
			</table>
		</div>
	`;

	sendEmail(
		file.userId.email,
		'File Access Request Notification',
		`Hi ${file.userId.name || 'Pal'},\n\nSomeone has requested access to your file: ${file.filename}.\n\nIf this was you, please verify the request using the OTP: ${otp}.\n\nIf not, you can ignore this email.\n\nFor your security, do not share your OTP with anyone.\n\nThank you,\nOpenBeam Team`,
		html
	);

	res.status(200).json({ success: true, message: 'OTP sent to your email', otpSent: true ,otp});
}

export const markDownloadComplete = async (req,res) => {
	const { id } = req.params;
	if(!id) return res.status(400).json({ message:'Missing id' });
	const file = await File.findOne({ fileId: id });
	if(!file) return res.status(404).json({ message:'Not found'});
	if (file.expiresAt && Date.now() >= new Date(file.expiresAt).getTime()) {
		try { await remove(file.filePath); } catch(e){ logger.warn('Failed removing file after expiry '+e.message); }
		await File.deleteOne({ _id: file._id });
		return res.json({ success:true, deleted:true, reason:'This file has expired' });
	}
	if(file.deleteAfterFirstView && (file.downloadCount + file.shareCount) > 0){
		try { await remove(file.filePath); } catch(e){ logger.warn('Failed removing file after first-view fallback '+e.message); }
		await File.deleteOne({ _id: file._id });
		return res.json({ success:true, deleted:true, reason:'This file has been deleted' });
	}
	if(file.deleteAfterDownload){
		try { await remove(file.filePath); } catch(e){ logger.warn('Failed removing file '+e.message); }
		await File.deleteOne({ _id: file._id });
		return res.json({ success:true, deleted:true, reason:'This file has been deleted' });
	}
	if(file.maxAccesses && (file.downloadCount + file.shareCount) >= file.maxAccesses){
		try { await remove(file.filePath); } catch(e){ logger.warn('Failed removing file after maxAccesses '+e.message); }
		await File.deleteOne({ _id: file._id });
		return res.json({ success:true, deleted:true, reason:'This file has reached its maximum number of accesses' });
	}
	res.status(200).json({ success:true, deleted:false });
};

export const getChunkMetadata = async (req, res) => {
	const { id } = req.params;
	if (!id) return res.status(404).json({ message: 'Missing id' });
	const file = await File.findOne({ fileId: id });
	if (!file) return res.status(404).json({ message: 'File not found' });
	let statSize = null;
	try {
		const st = await fsExtra.stat(file.filePath);
		statSize = st.size;
	} catch (e) {
		return res.status(500).json({ message: 'Failed to stat file' });
	}
	const CHUNK_SIZE = 1024 * 1024;
	const totalChunks = Math.ceil(statSize / CHUNK_SIZE);
	return res.status(200).json({
		fileId: file.fileId,
		filename: file.filename,
		size: statSize,
		chunkSize: CHUNK_SIZE,
		totalChunks,
		contentHash: file.contentHash || null,
		encrypted: file.encrypted,
	});
};


export const downloadChunkedFile = async (req, res) => {
	const { fileId } = req.params;
	const range = req.headers.range;

	if (!range) return res.status(416).send('Range header required.');

	const fileRecord = await File.findOne({ fileId });
	if (!fileRecord) return res.status(404).send('File not found.');
	const filePath = fileRecord.filePath;
	const fileSize = (await fsExtra.stat(filePath)).size;

	const [startStr, endStr] = range.replace(/bytes=/, '').split('-');
	const start = parseInt(startStr, 10);
	const end = parseInt(endStr, 10) || fileSize - 1;
	const chunkSize = end - start + 1;

	// Read IV (first 16 bytes of file)
	const fd = await fs.promises.open(filePath, 'r');
	const ivBuffer = Buffer.alloc(16);
	await fd.read(ivBuffer, 0, 16, 0); // Read IV from offset 0
	await fd.close();

	const adjustedStart = start + 16;
	const adjustedEnd = end + 16;

	const readStream = fs.createReadStream(filePath, {
		start: adjustedStart,
		end: adjustedEnd,
	});

	const counter = Buffer.from(ivBuffer);
	const blockSize = 16;
	const counterBlocksToSkip = Math.floor(start / blockSize);

	// Add counter offset (CTR mode)
	let carry = counterBlocksToSkip;
	for (let i = 15; i >= 0 && carry > 0; i--) {
		const sum = counter[i] + (carry & 0xff);
		counter[i] = sum & 0xff;
		carry >>= 8;
	}

	const decipher = createDecipheriv('aes-256-ctr', ENCRYPTION_KEY, counter);
	res.writeHead(206, {
		'Content-Range': `bytes ${start}-${end}/${fileSize - 16}`,
		'Accept-Ranges': 'bytes',
		'Content-Length': chunkSize,
		'Content-Type': 'application/octet-stream',
		'Content-Disposition': `attachment; filename="${fileRecord.filename}"`,
	});

	readStream.pipe(decipher).pipe(res);
};
export const updateDownloadLocation = async(req,res)=>{
	const { id } = req.params;
	if(!id) return res.status(400).json({ message:'Missing id' });
	const file = await File.findOne({
		fileId: req.params.id,
	}).select('filename');
	logger.info(`Updating download location for fileId=${req.params.id} from IP=${req.ip}`);
	const latitude = req.query?.latitude || req.body?.latitude || req.params?.latitude;
	const longitude = req.query?.longitude || req.body?.longitude || req.params?.longitude;
	const accuracy = req.query?.accuracy || req.body?.accuracy || req.params?.accuracy;
	if(latitude && longitude) {
		try {
			DownloadingLocation.create({
				fileId: id,
				fileName: file.filename,
				location: {
					latitude: Number(latitude),
					longitude: Number(longitude),
					accuracy: accuracy ? Number(accuracy) : undefined
				},
				ipAddress: req.ip
			})
		} catch (e) {
			logger.error('Failed to save download location', e);
		}
	}
	return res.status(200).json({ success:true, message:'Location updated' });
}

export const getDownloadUrl = async(req,res)=>{
	if(!req.params.id) return res.status(400).json({ message: 'No Id Provided' });
	const file = await File.findOne({
		fileId: req.params.id,
		fileType: { $ne: 'folder' },
	}).populate('userId','_id name email');
	logger.info(`Download requested for fileId=${req.params.id} from IP=${req.ip}`);
	if(!file){
		return res.status(404).json({ message: 'File not found' });
	}
	
    if (file.expiresAt && new Date() > new Date(file.expiresAt)) {
        await fsExtra.remove(file.filePath)
        await File.deleteOne({ _id: file._id });
        return res.status(404).json({ message: 'File has expired and was removed' });
    }
	const now = new Date();
	if(file.inactivityDays && file.lastAccessAt){
		const inactiveMs = now - new Date(file.lastAccessAt);
		if(inactiveMs > file.inactivityDays * 24 * 60 * 60 * 1000){
			await fsExtra.remove(file.filePath);
			await File.deleteOne({ _id: file._id });
			return res.status(404).json({ message: 'File removed after inactivity' });
		}
	}
	if(file.autoExtend && file.expiresAt){
		const remainingMs = new Date(file.expiresAt) - now;
		const totalLifetimeMs = (new Date(file.expiresAt) - new Date(file.uploadedAt));
		if(totalLifetimeMs > 0 && remainingMs / totalLifetimeMs < 0.25 && file.autoExtendedCount < 3){
			if((file.downloadCount + file.shareCount) >= file.autoExtendThreshold){
				try {
					const newExpire = getExpiresTime(file.autoExtendBy);
					file.expiresAt = new Date(newExpire);
					file.autoExtendedCount += 1;
				} catch(e){ logger.warn('Auto-extend failed '+e.message); }
			}
		}
	}
	// Ephemeral: delete after first view (view = metadata fetch)
	if(file.deleteAfterFirstView){
		const response = { ...file.toObject() };
		try { await fsExtra.remove(file.filePath); } catch(e){ logger.warn('Failed remove ephemeral first view '+ e.message); }
		await File.deleteOne({ _id: file._id });
		return res.json(response);
	}
	file.downloadCount++;
	file.lastAccessAt = now;
	if(file.maxAccesses && (file.downloadCount + file.shareCount) >= file.maxAccesses){
		const response = { ...file.toObject() };
		try { await fsExtra.remove(file.filePath); } catch(e){ logger.warn('Failed remove after maxAccess metadata '+ e.message); }
		await File.deleteOne({ _id: file._id });
		return res.json(response);
	}

	await file.save();
	res.json(file);
}


export const downloadChunkFiles = async (req, res) => {
	const { id, chunkIndex } = req.params;
	const file = await File.findOne({ fileId: id }).populate('userId','_id name email')
	if (!file) return res.status(404).json({ message: 'File not found' });

	const nowChunk = new Date();
	if(file.inactivityDays && file.lastAccessAt){
		const inactiveMs = nowChunk - new Date(file.lastAccessAt);
		if(inactiveMs > file.inactivityDays * 24*60*60*1000){
			return res.status(410).json({ message: 'This file has expired (inactivity).' });
		}
	}
	if(file.autoExtend && file.expiresAt){
		const remainingMs = new Date(file.expiresAt) - nowChunk;
		const totalLifetimeMs = (new Date(file.expiresAt) - new Date(file.uploadedAt));
		if(totalLifetimeMs>0 && remainingMs/ totalLifetimeMs < 0.25 && file.autoExtendedCount < 3){
			if((file.downloadCount + file.shareCount) >= file.autoExtendThreshold){
				try {
					const newExpire = getExpiresTime(file.autoExtendBy);
					file.expiresAt = new Date(newExpire);
					file.autoExtendedCount += 1;
					await file.save();
				} catch(e){ logger.warn('Auto-extend failed '+e.message); }
			}
		}
	}
	file.lastAccessAt = nowChunk;
	await file.save();

	const CHUNK_SIZE = 1024 * 1024;
	const index = Number(chunkIndex);
	if (!Number.isInteger(index) || index < 0) {
		return res.status(400).json({ success:false, message: 'Invalid chunk index' });
	}

	const filePath = file.filePath;
	let stat;
	try { stat = fs.statSync(filePath); } catch (e){
		return res.status(500).json({ success:false, message:'File stat error' });
	}
	const totalSize = stat.size;
	const totalChunks = Math.ceil(totalSize / CHUNK_SIZE);
	if(index >= totalChunks){
		return res.status(416).json({ success:false, message: 'Chunk index out of range', totalChunks });
	}
	const start = CHUNK_SIZE * index;
	const end = Math.min(start + CHUNK_SIZE - 1, totalSize - 1);

	const stream = fs.createReadStream(filePath, { start, end });
	stream.on('error', (err) => {
		logger.error('Stream error:', err);
		if(!res.headersSent) res.status(500).json({ success:false, message:'Stream error' });
	});

	res.status(206).set({
		'Content-Range': `bytes ${start}-${end}/${totalSize}`,
		'Content-Length': end - start + 1,
		'Content-Type': 'application/octet-stream',
		'Accept-Ranges': 'bytes',
		'X-Chunk-Index': index,
		'X-Chunk-Size': CHUNK_SIZE,
		'X-Total-Chunks': totalChunks,
		'Cache-Control': 'no-store'
	});

	stream.pipe(res);
	stream.on('end', () => {
		// logger.debug(`Chunk served id=${id} index=${index} bytes=${end-start+1}/${totalSize}`);
	});
};

export const downloadFolderZipChunk = async (req, res) => {
	try {
		const { folderId } = req.params;
		const { chunkIndex = 0, chunkSize = 50 } = req.query;
		if (!folderId) return res.status(400).json({ message: 'Missing folderId' });

		// Find all files in the folder
		const files = await File.find({ 
			fileId: folderId,
			dropzoneFile: { $ne: true }
		}).sort({ folderPath: 1, filename: 1 }); // Sort to maintain tree structure
		if (!files || files.length === 0) {
			return res.status(404).json({ message: 'No files found in folder' });
		}

		// Calculate chunk boundaries
		const start = chunkIndex * chunkSize;
		const end = start + Number(chunkSize);
		const chunkFiles = files.slice(start, end);

		res.setHeader('Content-Type', 'application/zip');
		res.setHeader('Content-Disposition', `attachment; filename=folder_${folderId}_chunk_${Number(chunkIndex) + 1}.zip`);

		const archive = archiver('zip', { zlib: { level: 9 } });
		archive.on('error', (err) => {
			logger.error(`Archiving error: ${err.message}`);
			if (!res.headersSent) res.status(500).end();
		});
		archive.pipe(res);

		const toZipPath = (p) => {
			const s = String(p || '').replace(/\\/g, '/');
			return s.replace(/^(\.\.\/|\/)+/g, '').replace(/^\/+/, '');
		};

		for (const file of chunkFiles) {
			const absPath = path.join(UPLOAD_DIR, file.fileId, file.folderPath);
			const entryName = toZipPath(file.folderPath || file.filename);
			logger.info(`Adding to zip: disk="${absPath}" -> entry="${entryName}"`);
			if (fs.existsSync(absPath)) {
				archive.file(absPath, { name: entryName });
			} else {
				logger.warn(`File not found on disk: ${absPath}`);
			}
		}

		await archive.finalize();
		if (typeof res.flush === 'function') {
			try { res.flush(); } catch (e) { /* ignore flush errors */ }
		}
	} catch (err) {
		logger.error(`ZIP Folder chunk download failed: ${err.message}`);
		if (!res.headersSent) {
			res.status(500).json({ message: 'Download failed' });
		}
	}
};

export const downloadFolderZipStream = async (req, res) => {
	try {
		const { folderId } = req.params;

		if (!folderId) {
			return res.status(400).json({
				message: "Missing folderId",
			});
		}

		const files = await File.find({
			fileId: folderId,
			dropzoneFile: { $ne: true },
		}).sort({
			folderPath: 1,
			filename: 1,
		});

		if (!files.length) {
			return res.status(404).json({
				message: "No files found",
			});
		}

		const zipName = `folder_${folderId}.zip`;

		res.setHeader("Content-Type", "application/zip");
		res.setHeader(
			"Content-Disposition",
			`attachment; filename="${zipName}"`
		);

		res.setHeader("Transfer-Encoding", "chunked");
		res.setHeader("Cache-Control", "no-cache");
		res.setHeader("Connection", "keep-alive");
		res.setHeader("X-Accel-Buffering", "no");

		const archive = archiver("zip", {
			zlib: { level: 6 },
		});

		let aborted = false;

		req.on("close", () => {
			if (!aborted) {
				aborted = true;
				archive.abort();
				logger.warn("Download aborted by client");
			}
		});

		archive.on("error", (err) => {
			logger.error("ZIP error:", err);

			if (!res.headersSent) {
				res.status(500).end();
			}
		});

		archive.on("warning", (err) => {
			logger.warn(err);
		});

		archive.pipe(res);

		const toZipPath = (p) => {
			const s = String(p || "")
				.replace(/\\/g, "/");

			return s
				.replace(/^(\.\.\/|\/)+/g, "")
				.replace(/^\/+/, "");
		};

		for (const file of files) {
			if (aborted) break;

			const absPath = path.join(
				UPLOAD_DIR,
				file.fileId,
				file.folderPath
			);

			const entryName =
				toZipPath(
					file.folderPath ||
					file.filename
				);

			if (fs.existsSync(absPath)) {
				archive.file(absPath, {
					name: entryName,
				});
			} else {
				logger.warn(
					"Missing file:",
					absPath
				);
			}
		}

		await archive.finalize();

	} catch (err) {
		logger.error(
			"Folder ZIP download failed:",
			err
		);

		if (!res.headersSent) {
			res.status(500).json({
				message: "Download failed",
			});
		}
	}
};
export const downloadMultipleFiles = async (req, res) => {
    try {
        const { fileIds, chunkIndex = 0, chunkSize = 50 } = req.body;

        if (!fileIds || !Array.isArray(fileIds)) {
            return res.status(400).json({ message: 'fileIds array required' });
        }

        // Calculate chunk boundaries
        const start = chunkIndex * chunkSize;
        const end = start + chunkSize;
        const chunkFileIds = fileIds.slice(start, end);

        const files = await File.find({ _id: { $in: chunkFileIds } });

        if (!files || files.length === 0) {
            return res.status(404).json({ message: 'No files found' });
        }

        // Set response headers before piping archive
        res.setHeader('Content-Type', 'application/zip');
        res.setHeader('Content-Disposition', `attachment; filename=files_chunk_${chunkIndex + 1}.zip`);

        const archive = archiver('zip', { zlib: { level: 9 } });

        // Attach error handler to avoid silent failures
        archive.on('error', (err) => {
            logger.error(`Archiving error: ${err.message}`);
            if (!res.headersSent) res.status(500).end();
        });

        archive.pipe(res);

		const toZipPath = (p) => {
			const s = String(p || '').replace(/\\/g, '/');
			return s.replace(/^(\.\.\/|\/)+/g, '').replace(/^\/+/, '');
		};

        for (const file of files) {
			const absPath = path.join(UPLOAD_DIR, file.fileId, file.folderPath);
			const entryName = toZipPath(file.folderPath || file.filename);
			logger.info(`Adding to zip: disk="${absPath}" -> entry="${entryName}"`);
			if (fs.existsSync(absPath)) {
				archive.file(absPath, { name: entryName });
			} else {
				logger.warn(`File not found on disk: ${absPath}`);
			}
        }

        await archive.finalize();
    } catch (err) {
        logger.error(`ZIP Full Folder download failed: ${err.message}`);
        if (!res.headersSent) {
            res.status(500).json({ message: 'Download failed' });
        }
    }
};


export const downloadFolderFileById = async (req, res) => {
	const { folderId, fileId } = req.params;

	if (!folderId || !fileId) {
		return res.status(400).json({ message: 'Missing folderId or fileId' });
	}

	const file = await File.findOne({ 
		_id: fileId,
		fileType: { $ne: 'folder' },
		dropzoneFile: { $ne: true },
	});
	if (!file) {
		return res.status(404).json({ message: 'File not found' });
	}
	
	const filePath = path.join(UPLOAD_DIR, file.fileId, file.folderPath);

	if (!fs.existsSync(filePath)) {
		return res.status(404).json({ message: 'File not found on disk' });
	}

	const mimeType = mime.lookup(file.filename) || 'application/octet-stream';

	res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(file.filename)}"`);
	res.setHeader('Content-Type', mimeType);

	const stream = fs.createReadStream(filePath);
	stream.pipe(res);
};


/* export const getFolderForUniqueId = async (req, res) => {
	const { uniqueId } = req.query;
	const { folderId } = req.params;
	if(!uniqueId) return res.status(404).json({success:false, message: 'Missing uniqueId' });
	if (!folderId) return res.status(404).json({success:true, message: 'Missing folderId' });

	const files = await File.find({ 
		fileId: folderId,
		uniqueId:uniqueId,
		fileType: { $ne: 'folder' },
		dropzoneFile: { $ne: true },
	});
	if(!files || files.length <= 0) return res.status(404).json({success:false, message: 'No files found in this folder' });
	const status = {
		images: 0,
		videos: 0,
		documents: 0,
		audio: 0,
		archives: 0,
		code: 0,
		other: 0
	};

	function getFileCategory(filename) {
		const ext = filename.split('.').pop().toLowerCase();

		const imageExts = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'svg', 'webp'];
		const videoExts = ['mp4', 'mov', 'avi', 'wmv', 'mkv', 'webm'];
		const docExts = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'md'];
		const audioExts = ['mp3', 'wav', 'aac', 'ogg', 'flac'];
		const archiveExts = ['zip', 'rar', '7z', 'tar', 'gz'];
		const codeExts = ['js', 'ts', 'html', 'css', 'py', 'cpp', 'java', 'json', 'xml'];

		if (imageExts.includes(ext)) return 'images';
		if (videoExts.includes(ext)) return 'videos';
		if (docExts.includes(ext)) return 'documents';
		if (audioExts.includes(ext)) return 'audio';
		if (archiveExts.includes(ext)) return 'archives';
		if (codeExts.includes(ext)) return 'code';
		return 'other';
	}

	function buildTree(files) {
		const root = [];
		const pathMap = new Map();
		let totalSize = 0;

		const sortedFiles = files.sort((a, b) =>
			a.folderPath.localeCompare(b.folderPath)
		);

		for (const file of sortedFiles) {
			const fileNameFileId = ()=> { return `${sanitizeFilename(file.filename)}-${Date.now()}`; };
			const pathParts = file.folderPath.split('/');
			let currentPath = '';
			let currentParent = root;

			pathParts.forEach((part, index) => {
				const isLast = index === pathParts.length - 1;
				currentPath = currentPath ? `${currentPath}/${part}` : part;

				if (!pathMap.has(currentPath)) {
					const node = {
						type: isLast ? 'file' : 'folder',
						id:fileNameFileId(),
						isExpanded: true,
						name: part,
						...(isLast ? {
							size: file.size,
							id: file._id,
							path: file.folderPath,
							filename: file.filename,
							url: file.fileUrl,
							note: file.note,
							uploadedAt: file.uploadedAt,
							expiresAt:file.expiresAt,
							unlockTime:file.unlockTime,
							isLocked:file.isLocked,
						} : { children: [] })
					};

					pathMap.set(currentPath, node);
					currentParent.push(node);

					if (isLast && file.size) {
						totalSize += file.size;
						const category = getFileCategory(file.filename || '');
						status[category]++;
					}
				}

				if (!isLast) {
					currentParent = pathMap.get(currentPath).children;
				}
			});
		}

		return { tree: root, totalSize };
	}

	const { tree, totalSize } = buildTree(files);
	const sample = files[0] || {};

	res.status(200).json({
		success: true,
		message: "Folder tree fetched successfully",
		metaData: {
			folderId,
			name: sample.folderPath?.split('/')?.[0] || 'Unnamed Folder',
			notes: sample.note,
			size: totalSize,
			downloadCount: sample.downloadCount ?? 0,
			shareCount: sample.shareCount ?? 0,
			totalFolderSize: totalSize,
			filesCount: files.length,
			stats:status,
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
			tree,
		}
	});
}; */


export const getFolderTree = async (req, res) => {
	const { folderId } = req.params;
	if (!folderId) return res.status(404).json({success:true, message: 'Missing folderId' });

	const files = await File.find({
		fileId: folderId,
		fileType: { $ne: 'file' },
		dropzoneFile: { $ne: true }, 
	}).lean();
	if(!files || files.length <= 0) return res.status(404).json({success:false, message: 'No files found in this folder' });
	const status = {
		images: 0,
		videos: 0,
		documents: 0,
		audio: 0,
		archives: 0,
		code: 0,
		other: 0
	};

	function getFileCategory(filename) {
		const ext = filename.split('.').pop().toLowerCase();

		const imageExts = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'svg', 'webp'];
		const videoExts = ['mp4', 'mov', 'avi', 'wmv', 'mkv', 'webm'];
		const docExts = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'md'];
		const audioExts = ['mp3', 'wav', 'aac', 'ogg', 'flac','m4a'];
		const archiveExts = ['zip', 'rar', '7z', 'tar', 'gz'];
		const codeExts = ['js', 'ts', 'html', 'css', 'py', 'cpp', 'java', 'json', 'xml'];

		if (imageExts.includes(ext)) return 'images';
		if (videoExts.includes(ext)) return 'videos';
		if (docExts.includes(ext)) return 'documents';
		if (audioExts.includes(ext)) return 'audio';
		if (archiveExts.includes(ext)) return 'archives';
		if (codeExts.includes(ext)) return 'code';
		return 'other';
	}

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
						id:uuidv4(),
						isExpanded: true,
						name: part,
						...(isLast ? {
							size: file.size,
							id: file._id,
							path: file.folderPath,
							filename: file.filename,
							url: file.fileUrl,
							note: file.note,
							uploadedAt: file.uploadedAt,
							expiresAt:file.expiresAt,
							unlockTime:file.unlockTime,
							isLocked:file.isLocked,
						} : { children: [] })
					};

					pathMap.set(currentPath, node);
					currentParent.push(node);

					if (isLast && file.size) {
						totalSize += file.size;
						const category = getFileCategory(file.filename || '');
						status[category]++;
					}
				}

				if (!isLast) {
					currentParent = pathMap.get(currentPath).children;
				}
			});
		}

		return { tree: root, totalSize };
	}

	const { tree, totalSize } = buildTree(files);
	const sample = files[0] || {};

	return res.status(200).json({
		success: true,
		message: "Folder tree fetched Successfully",
		metaData: {
			folderId,
			name: sample.folderPath?.split('/')?.[0] || 'Unnamed Folder',
			notes: sample.note,
			size: totalSize,
			downloadCount: sample.downloadCount ?? 0,
			shareCount: sample.shareCount ?? 0,
			totalFolderSize: totalSize,
			filesCount: files.length,
			stats:status,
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
			tree,
		}
	});
};

export const resolveCustomLink = async (req, res) => {
    const { slug } = req.params;
    const normalized = normalizeCustomLink(slug);
    if (!normalized) return res.status(400).json({ message: 'Invalid slug' });
    const file = await File.findOne({ customLink: normalized }).lean();
    if (!file) return res.status(404).json({ message: 'Not found' });

    // Basic expiry check (reuse existing logic)
    if (file.expiresAt && new Date(file.expiresAt) < new Date()) {
        try { await fsExtra.remove(file.filePath); } catch {}
        await File.deleteOne({ _id: file._id });
        return res.status(404).json({ message: 'File has expired and was removed' });
    }
    return res.status(200).json({
        fileId: file.fileId,
        shareUrl: file.shareUrl,
        filename: file.filename,
        size: file.size,
    });
};

export const checkCustomLinkAvailability = async (req, res) => {
    const raw = String(req.query.slug || '');
    const normalized = normalizeCustomLink(raw);
    if (!normalized) return res.status(400).json({ available: false, message: 'Invalid slug' });
    const exists = await File.findOne({ customLink: normalized }).select('_id').lean();
    return res.status(200).json({ available: !exists });
};

export const moveToCustomLinkDownload = async (req, res) => {
    const { slug } = req.params;
    const normalized = (slug || '').trim().toLowerCase();
    const file = await File.findOne({ customLink: normalized }).lean();
    if (!file) return res.status(404).send('Not found');
    return res.redirect(302, `${process.env.CLIENT_URL}/download/${file.fileId}`);
}



