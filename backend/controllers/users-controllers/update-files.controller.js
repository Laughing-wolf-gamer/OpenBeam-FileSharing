import redis from "../../lib/connectRed.js";
import { recordAdminActivity } from '../../lib/adminActivity.js';
import { deleteManyFilesAndCleanup, deleteOneFileAndCleanup } from "../../lib/fileDeletion.service.js";
import logger from "../../lib/winston.utils.js";
import File from "../../models/File.model.js";
import User from "../../models/user.model.js";
import bcrypt from 'bcryptjs';
import fsExtra from 'fs-extra';
import fs from 'fs';
import path from 'path';
import { UPLOAD_DIR } from '../../middleware/uploader.middleware.js';
import { getExpiresTime, sanitizeFilename } from '../../lib/other.utils.js';
import { hashFileStream } from '../../lib/crypto.utils.js';
import {
	SUBSCRIPTION_FEATURES,
	getEntitlementSnapshotForUser,
	hasEntitlement,
} from '../../lib/subscriptionEntitlements.js';

const { move, remove, pathExists, stat } = fsExtra;

const getIncomingFile = (req) => {
	if (!req?.files || typeof req.files !== 'object') return null;
	if (req.files.file?.path) return req.files.file;
	const first = Object.values(req.files).find((f) => f && typeof f === 'object' && f.path);
	return first || null;
};

const toNumberOrNull = (value) => {
	if (value === null || value === '' || value === undefined) return null;
	const parsed = Number(value);
	return Number.isFinite(parsed) ? parsed : null;
};

const toDateOrNull = (value) => {
	if (value === null || value === '' || value === undefined) return null;
	if (typeof value === 'string') {
		const asDate = new Date(value);
		if (!Number.isNaN(asDate.getTime())) return asDate;
		return getExpiresTime(value);
	}
	const asDate = new Date(value);
	if (Number.isNaN(asDate.getTime())) {
		throw new Error('Invalid date value');
	}
	return asDate;
};

export const getOwnFileSettings = async (req, res) => {
	const userId = req.user?.id;
	const { id } = req.params;

	if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });
	if (!id) return res.status(400).json({ success: false, message: 'Missing file id' });

	const file = await File.findOne({
		fileId: id,
		userId,
		fileType: { $ne: 'folder' },
		dropzoneFile: { $ne: true },
	})
		.populate('brandingPreset', '_id primaryColor backgroundStart backgroundEnd textColor logoUrl backgroundUrl')
		.lean();

	if (!file) return res.status(404).json({ success: false, message: 'File not found' });
	file.hasPassword = Boolean(file.password);

	delete file.password;
	delete file.encryptedKey;
	delete file.encryptionIv;
	delete file.iv;

	return res.status(200).json({
		success: true,
		message: 'File settings fetched successfully',
		file,
	});
};

export const replaceFileWithoutChangingLink = async (req, res) => {
	const userId = req.user?.id;
	if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });

	const { id } = req.params;
	if (!id) return res.status(400).json({ success: false, message: 'Missing file id' });

	const user = await User.findById(userId).select('role hasActiveSubscription priceId').lean();
	if (!user) return res.status(404).json({ success: false, message: 'User not found' });
	const entitlementSnapshot = await getEntitlementSnapshotForUser(user);
	if (!hasEntitlement(entitlementSnapshot, SUBSCRIPTION_FEATURES.FILE_REPLACE_KEEP_LINK)) {
		return res.status(403).json({
			success: false,
			code: 'PREMIUM_FEATURE_REQUIRED',
			feature: SUBSCRIPTION_FEATURES.FILE_REPLACE_KEEP_LINK,
			message: 'Replace file without changing link is a premium feature.',
		});
	}

	const file = await File.findOne({
		fileId: id,
		userId,
		fileType: { $ne: 'folder' },
		dropzoneFile: { $ne: true },
	});

	if (!file) return res.status(404).json({ success: false, message: 'File not found' });

	if (file.encrypted) {
		return res.status(400).json({
			success: false,
			message: 'Encrypted files are not supported for replace in this endpoint.',
		});
	}

	const incoming = getIncomingFile(req);
	if (!incoming?.path) {
		return res.status(400).json({ success: false, message: 'No replacement file uploaded' });
	}

	const tempPath = incoming.path;
	let finalFilePath = null;

	try {
		const originalName = incoming.originalName || file.filename || 'file';
		const ext = path.extname(originalName);
		const base = path.basename(originalName, ext);
		const sanitizedBase = sanitizeFilename(base) || 'file';
		const finalFilename = `${sanitizedBase}-${Date.now()}${ext}`;
		finalFilePath = path.join(UPLOAD_DIR, finalFilename);

		await move(tempPath, finalFilePath, { overwrite: true });

		const [st, contentHash] = await Promise.all([
			stat(finalFilePath),
			hashFileStream(fs.createReadStream(finalFilePath)),
		]);

		const previousPath = file.filePath;
		file.filename = finalFilename;
		file.filePath = finalFilePath;
		file.fileUrl = `${process.env.API_URL}/api/files/${path.basename(finalFilePath)}`;
		file.size = st.size;
		file.contentHash = contentHash;
		file.lastAccessAt = new Date();

		await file.save();

		if (previousPath && previousPath !== finalFilePath && await pathExists(previousPath)) {
			await remove(previousPath);
		}

		await Promise.allSettled([
			redis.del(`recent_uploads:${userId}`),
			redis.del(`user_share_files:${userId}`),
		]);

		const safe = file.toObject();
		delete safe.password;
		delete safe.encryptedKey;
		delete safe.encryptionIv;
		delete safe.iv;

		return res.status(200).json({
			success: true,
			message: 'File replaced successfully without changing link',
			file: safe,
			fileId: file.fileId,
			shareUrl: file.shareUrl,
		});
	} catch (error) {
		logger.error(`replaceFileWithoutChangingLink error for fileId=${id}: ${error.message}`);

		if (tempPath && await pathExists(tempPath)) {
			await remove(tempPath).catch(() => {});
		}
		if (finalFilePath && await pathExists(finalFilePath)) {
			await remove(finalFilePath).catch(() => {});
		}

		return res.status(500).json({ success: false, message: 'Failed to replace file' });
	}
};

export const updateFileLifecycle = async (req, res) => {
	const userId = req.user.id;
	if(!userId) return res.status(400).json({ message: 'User ID is required' });
	const { id } = req.params;
	if(!id) return res.status(400).json({ message: 'Missing id' });
	const user = await User.findById(userId).select('role hasActiveSubscription priceId').lean();
	if(!user) return res.status(404).json({ success:false, message: 'User not found' });
	const entitlementSnapshot = await getEntitlementSnapshotForUser(user);
	const canUseAdvancedLifecycle = hasEntitlement(
		entitlementSnapshot,
		SUBSCRIPTION_FEATURES.FILE_LIFECYCLE_ADVANCED
	);
	const file = await File.findOne({
		fileId: id,
		userId,
		fileType: 'file',
		dropzoneFile: { $ne: true }
	});
	if(!file) return res.status(404).json({ message: 'File not found' });

	if(file.userId && file.userId.toString() !== userId){
		return res.status(403).json({ message: 'Not allowed to modify this file' });
	}

	const fields = [
		'expiresAt',
		'encrypted',
		'isLocked',
		'unlockTime',
		'deleteAfterDownload',
		'inactivityDays',
		'autoExtend',
		'autoExtendThreshold',
		'autoExtendBy',
		'maxAccesses',
		'requiredAccess',
	];
	const premiumOnlyFields = new Set([
		'isLocked',
		'unlockTime',
		'inactivityDays',
		'autoExtend',
		'autoExtendThreshold',
		'autoExtendBy',
		'requiredAccess',
	]);
	const totalAccesses = (file.downloadCount || 0) + (file.shareCount || 0);
	logger.info(`updateFileLifecycle for fileId + shareCount ${file.shareCount}`);
	if(file.maxAccesses && totalAccesses >= file.maxAccesses){
		await deleteOneFileAndCleanup({ file, redis });
		return res.json({ success:true, deleted:true, reason:'maxAccesses reached' });
	}
	if(file.deleteAfterDownload && (file.downloadCount || 0) > 0){
		await deleteOneFileAndCleanup({ file, redis });
		return res.json({ success:true, deleted:true, reason:'deleteAfterDownload already satisfied' });
	}
	let changed = false;
	const rejectedPremiumFields = [];
	const hasPasswordKey = Object.prototype.hasOwnProperty.call(req.body, 'password');
	const hasClearPasswordKey = Object.prototype.hasOwnProperty.call(req.body, 'clearPassword');

	if (hasClearPasswordKey && req.body.clearPassword) {
		file.password = '';
		file.encrypted = false;
		changed = true;
	}

	if (hasPasswordKey) {
		const rawPassword = typeof req.body.password === 'string' ? req.body.password.trim() : '';
		if (rawPassword.length === 0 && !hasClearPasswordKey) {
			return res.status(400).json({ success: false, message: 'Password cannot be empty' });
		}
		if (rawPassword.length > 0) {
			if (rawPassword.length < 4) {
				return res.status(400).json({ success: false, message: 'Password must be at least 4 characters' });
			}
			file.password = bcrypt.hashSync(rawPassword, bcrypt.genSaltSync(10));
			file.encrypted = true;
			changed = true;
		}
	}

	for(const f of fields){
		if(Object.prototype.hasOwnProperty.call(req.body, f)){
			if (premiumOnlyFields.has(f) && !canUseAdvancedLifecycle) {
				rejectedPremiumFields.push(f);
				continue;
			}
			switch(f){
				case 'expiresAt':
					file.expiresAt = toDateOrNull(req.body[f]);
					break;
				case 'unlockTime':
					file.unlockTime = toDateOrNull(req.body[f]);
					break;
				case 'requiredAccess':
					file[f] = !!req.body[f];
					break;
				case 'deleteAfterDownload':
				case 'autoExtend':
				case 'isLocked':
				case 'encrypted':
					file[f] = !!req.body[f];
					break;
				case 'inactivityDays':
					file[f] = toNumberOrNull(req.body[f]);
					break;
				case 'autoExtendThreshold':
				case 'maxAccesses':
					file[f] = toNumberOrNull(req.body[f]);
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

	if (Object.prototype.hasOwnProperty.call(req.body, 'isLocked') && !file.isLocked) {
		file.unlockTime = null;
	}
	if (Object.prototype.hasOwnProperty.call(req.body, 'encrypted') && !file.encrypted && !hasPasswordKey) {
		file.password = '';
	}

	if (rejectedPremiumFields.length > 0 && !changed) {
		return res.status(403).json({
			success: false,
			code: 'PREMIUM_FEATURE_REQUIRED',
			feature: SUBSCRIPTION_FEATURES.FILE_LIFECYCLE_ADVANCED,
			message: `Premium subscription required for: ${rejectedPremiumFields.join(', ')}`,
		});
	}

	if(!changed){
		return res.status(400).json({success:false, message: 'No lifecycle fields provided' });
	}
	

	await file.save();
	const updatedFile = await File.findOne({
		fileId: id,
		userId,
		fileType: { $ne: 'folder' },
		dropzoneFile: { $ne: true }
	}).populate('brandingPreset','_id primaryColor backgroundStart backgroundEnd textColor logoUrl backgroundUrl').lean();
	if (updatedFile) {
		updatedFile.hasPassword = Boolean(updatedFile.password);
		delete updatedFile.password;
		delete updatedFile.encryptedKey;
		delete updatedFile.encryptionIv;
		delete updatedFile.iv;
	}

	const usedPremiumFields = canUseAdvancedLifecycle ? fields.filter(field => premiumOnlyFields.has(field) && Object.prototype.hasOwnProperty.call(req.body, field)) : [];
	if (usedPremiumFields.length) {
		void recordAdminActivity({ type: 'premium_service_used', userId, resourceId: String(id), features: usedPremiumFields });
	}
	return res.status(200).json({ success:true,message:"File updated successfully", deleted:false, file: updatedFile });
};


export const deleteFileByUniqueId = async (req, res) => {
	try {
		const fileId = req.params.id;
		const uniqueId = req.query.uniqueId;
		if(!fileId) return res.status(400).json({ message: 'Missing fileId' });
		if(!uniqueId) return res.status(400).json({ message: 'Missing uniqueId' });
		try {
			await redis.del(`recent_uploads:${uniqueId}`);
		} catch (error) {
			logger.error('Error clearing recent uploads cache for uniqueId: ', error);
		}
		const fileToDelete = await File.findOne({ uniqueId, fileId }).lean();
		if (!fileToDelete) {
			return res.status(404).json({ message: 'File not found' });
		}
		
		await deleteOneFileAndCleanup({ file: fileToDelete, redis });
		return res.status(200).json({ message: 'File deleted successfully' ,fileId});
	} catch (error) {
		logger.error('Error deleting file: ',error);
		return res.status(500).json({ message: 'Internal server error' });
	}
}


export const deleteFile = async (req, res) => {
	try {
		const userId = req.user.id;
		if(!userId){
			logger.warn('deleteFile: Missing userId in request');
			return res.status(400).json({ message: 'User ID is required' });
		}
		const fileId = req.params.id;
		if(!fileId) {
			logger.warn('deleteFile: Missing fileId in request parameters');
			return res.status(404).json({ message: 'File not found' });
		}
		let file = await File.findOne({
			fileId,
			userId,
			fileType: { $ne: 'folder' },
		}).lean();
		if(!file){
			file = await File.findOne({
				fileId,
				fileType: { $ne: 'folder' },
			}).lean();
		}
		try {
			await Promise.allSettled([
				redis.del(`recent_uploads:${userId}`),
				redis.del(`user_share_files:${userId}`),
				redis.del(`drop_zone_recent:${userId}`),
				deleteOneFileAndCleanup({ file, redis, updateUserSize: true }),
			])
		} catch (error) {
			logger.error('Error clearing recent uploads cache for userId: ', error);
		}
		return res.status(200).json({ message: 'File deleted successfully',fileId });
	} catch (error) {
		logger.error('Error deleting file: ', error);
		res.status(500).json({ message: 'Internal server error' });
	}
}

export const deleteBulkByUniqueId = async(req,res)=>{
	try {
		const { uniqueId } = req.query;
		const { ids } = req.body;
		if (!Array.isArray(ids) || ids.length === 0) {
			return res.status(400).json({ message: 'No file IDs provided.' });
		}
		const files = await File.find({
			fileId: { $in: ids },
			uniqueId: { $in: [uniqueId] },
			fileType: { $ne: 'folder' }
		}).lean();
		try{
			await Promise.all([
				redis.del(`recent_uploads:${uniqueId}`),
				redis.del(`user_share_files:${uniqueId}`),
				deleteManyFilesAndCleanup({ files, redis })
			])
		} catch (error) {
			logger.error('Error clearing recent uploads cache for uniqueId: ', error);
		}
		return res.status(200).json({ message: 'Files deleted successfully',ids });
	} catch (error) {
		logger.error('Error deleting bulk files by uniqueId: ' + error.message);
		return res.status(500).json({ message: 'Internal server error' });
	}
}


export const deleteBulk = async (req, res) => {
	try {
		const userId = req.user.id;
		const { ids } = req.body;
		console.log('deleteBulk called with userId:', userId, 'ids:', ids);
		try {
			await Promise.all([
				redis.del(`recent_uploads:${userId}`),
				redis.del(`user_share_files:${userId}`),
				redis.del(`user_folders:${userId}`),
			])
		} catch (error) {
			logger.error('Error fetching files for bulk delete: ', error);
		}
		if (!Array.isArray(ids) || ids.length === 0) {
			return res.status(400).json({ error: 'No file IDs provided.' });
		}
		const files = await File.find({
			fileId: { $in: ids },
			userId: { $in: [userId] },
			fileType: { $ne: 'folder' },
		}).lean();
		await deleteManyFilesAndCleanup({ files, redis });
		
		return res.status(200).json({ message: 'Files deleted successfully',ids });
	} catch (error) {
		logger.error('Error deleting bulk files: ', error);
		return res.status(500).json({ message: 'Internal server error' });
	}
};
