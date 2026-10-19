import redis from "../../lib/connectRed.js";
import { deleteOneFileAndCleanup } from "../../lib/fileDeletion.service.js";
import logger from "../../lib/winston.utils.js";
import File from "../../models/File.model.js";
import fs from 'node:fs';
import fsExtra from 'fs-extra';
import mime from 'mime-types';

export const getDropZoneUserFiles = async(req,res)=>{
	const userId = req.user.id;
	if(!userId) return res.status(404).json({success:true, message: 'User ID is required' });
	const keyBase = `drop_zone_recent:${userId}`;
	const sanitize = (f) => ({
		fileId: f.fileId,
		filename: f.filename,
		size: f.size,
		totalSize: f.totalSize,
		uploadedAt: f.uploadedAt,
		createdAt: f.createdAt,
		updatedAt: f.updatedAt,
		expiresAt: f.expiresAt,
		dropzoneFile: true,
	});
	const fetchFiles = async ()=>{
		const files = await File.find({
			userId,
			dropzoneFile: { $in: true },
			fileType: { $ne: 'folder' },
		}).sort({createdAt:-1});
		logger.info(`getDropZoneUserFiles: Fetched ${files.length} files from database for userId ${userId}`);
		const sanitized = files.map(sanitize);
		await redis.set(keyBase, JSON.stringify(sanitized), 'EX', 60 * 5); // cache for 5 minutes
		return sanitized;
	}
	const cached = await redis.get(keyBase);
	if (cached) {
		const parsed = JSON.parse(cached);
		if(parsed && Array.isArray(parsed) && parsed.length <= 0){
			const files = await fetchFiles();
			return res.status(200).json({success:true,message:"Files fetched successfully!", files });
		}
		logger.info(`getDropZoneUserFiles: Fetched ${parsed.length} files from cache for userId ${userId}`);
		return res.status(200).json({success:true,message:"Files fetched successfully!", files: parsed });
	}
	const files = await fetchFiles();
	return res.status(200).json({success:true,message:"Files fetched successfully!", files});
}
export const getDropZoneFileBinary = async (req, res) => {
	try {
		const userId = req.user?.id;
		const { id } = req.params;
		if (!userId) {
			return res.status(401).json({ message: 'Unauthorized' });
		}
		if (!id) {
			return res.status(400).json({ message: 'File ID is required' });
		}

		const file = await File.findOne({
			fileId: id,
			userId,
			dropzoneFile: true,
			fileType: { $ne: 'folder' },
		}).select('fileId filename filePath expiresAt').lean();
		if (!file) {
			return res.status(404).json({ message: 'File not found' });
		}

		if (file.expiresAt && new Date() > new Date(file.expiresAt)) {
			const full = await File.findOne({ fileId: id, userId, dropzoneFile: true });
			if (full) {
				await deleteOneFileAndCleanup({ file: full, redis });
			}
			return res.status(404).json({ message: 'File has expired and was removed' });
		}

		const fileExists = await fsExtra.pathExists(file.filePath);
		if (!fileExists) {
			return res.status(404).json({ message: 'File not found' });
		}

		const contentType = mime.lookup(file.filename) || 'application/octet-stream';
		res.setHeader('Content-Type', contentType);
		const filename = String(file.filename);
		const fallbackName = filename.replace(/[^\x20-\x7e]|["\\]/g, '_');
		const encodedName = encodeURIComponent(filename).replace(/['()*]/g, char => `%${char.charCodeAt(0).toString(16)}`);
		res.setHeader('Content-Disposition', `inline; filename="${fallbackName}"; filename*=UTF-8''${encodedName}`);
		res.setHeader('Cache-Control', 'no-store, private, max-age=0');
		res.setHeader('Pragma', 'no-cache');
		res.setHeader('Expires', '0');
		res.setHeader('X-Content-Type-Options', 'nosniff');
		res.setHeader('Cross-Origin-Resource-Policy', 'same-site');

		const stream = fs.createReadStream(file.filePath);
		stream.on('error', (err) => {
			logger.error('getDropZoneFileBinary stream error: ' + err.message);
			if (!res.headersSent) {
				res.status(500).json({ message: 'Failed to read file' });
			} else {
				res.end();
			}
		});
		return stream.pipe(res);
	} catch (err) {
		logger.error('getDropZoneFileBinary error: ' + (err?.message || err));
		return res.status(500).json({ message: 'Internal server error' });
	}
};
