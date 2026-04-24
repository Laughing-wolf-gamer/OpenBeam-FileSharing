import mongoose from 'mongoose';
import UploadAttempt from '../models/uploadAttempt.model.js';
import redis from '../lib/connectRed.js';
import logger from '../lib/winston.utils.js';

const getIp = (req) =>
    req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
    req.connection?.remoteAddress ||
    req.socket?.remoteAddress ||
    req.ip ||
    undefined;

const normStr = (v) => (typeof v === 'string' ? v.trim() : undefined);
const toFiles = (arr) =>
	Array.isArray(arr)
	? arr
		.map((f) => ({
			clientId: normStr(f?.id || f?.clientId),
			name: normStr(f?.name) || 'unknown',
			size: Number(f?.size) || 0,
			type: normStr(f?.type),
			relativePath: normStr(f?.relativePath || f?.path || f?.filePath),
		}))
		.filter((f) => f.name && Number.isFinite(f.size))
	: [];

export const startAttempt = async (req, res) => {
	const {
		userId,
		guestEmail,
		recipientEmails,
		files,
		totalBytes,
		note,
		zipMerged,
		userAgent,
		scope,        
		folderId,     
		folderName,   
	} = req.body;
	const normFiles = toFiles(files);

	if (normFiles.length <= 0) {
		return res.status(400).json({ success: false, message: 'No valid files provided' });
	}
	const derivedScope =
		scope === 'folder' || folderId
			? 'folder'
			: 'file';

	const attempt = await UploadAttempt.create({
		userId: mongoose.isValidObjectId(userId) ? userId : undefined,
		guestEmail: normStr(guestEmail),
		recipientEmails: Array.isArray(recipientEmails)
			? recipientEmails.map(normStr).filter(Boolean)
			: [],
		files: normFiles,
		totalFiles: normFiles.length,
		totalBytes: totalBytes || normFiles.reduce((s, f) => s + f.size, 0),
		note: normStr(note),
		zipMerged: !!zipMerged,
		scope: derivedScope,
		folderId: derivedScope === 'folder' ? normStr(folderId) : undefined,
		folderName: derivedScope === 'folder' ? normStr(folderName) : undefined,
		status: 'started',
		progress: 0,
		ipAddress: normStr(req.body?.ipAddress) || getIp(req),
		userAgent: normStr(userAgent) || normStr(req.headers['user-agent']),
	});
	try {
		await redis.set(`attempt:${attempt._id}`, JSON.stringify(attempt), 'EX', 60 * 10); // 10 min expiry
		await redis.set(`uploading:${attempt._id}`, 'started', 'EX', 60 * 10);
	} catch (err) {
		// log but don't block
		logger.error('Redis cache error (startAttempt):', err);
	}

	return res.status(201).json({ success: true, attempt });
}

export const updateProgress = async (req, res) => {
	const { id } = req.params;
	const pct = Math.max(0, Math.min(100, Number(req.body?.progress) || 0));
	const set = { progress: pct };

	if (Number.isFinite(Number(req.body?.completedFiles))) set.completedFiles = Number(req.body.completedFiles);
	if (Number.isFinite(Number(req.body?.completedBytes))) set.completedBytes = Number(req.body.completedBytes);

	// Check Redis for current status and progress
	let cachedAttempt = null;
	let skipDb = false;
	try {
		const cached = await redis.get(`attempt:${id}`);
		if (cached) {
			cachedAttempt = JSON.parse(cached);
			// If already completed or failed, skip DB update
			if (cachedAttempt.status === 'success' || cachedAttempt.status === 'failed') {
				skipDb = true;
			}
			// Only update DB if progress changed by at least 5%
			if (!skipDb && typeof cachedAttempt.progress === 'number' && Math.abs(cachedAttempt.progress - pct) < 5) {
				skipDb = true;
			}
		}
	} catch (err) {
		logger.error('Redis cache error (updateProgress pre-check):', err);
	}

	let attempt = cachedAttempt;
	if (!skipDb) {
		attempt = await UploadAttempt.findByIdAndUpdate(id, { $set: set }, { new: true });
		if (!attempt) return res.status(404).json({ success: false, message: 'Not found' });
	}
	// Update Redis cache for progress
	try {
		await redis.set(`attempt:${id}`, JSON.stringify({ ...(attempt || {}), ...set }), 'EX', 60 * 10);
		await redis.set(`uploading:${id}`, `progress:${pct}`, 'EX', 60 * 10);
	} catch (err) {
		logger.error('Redis cache error (updateProgress):', err);
	}
	return res.status(200).json({ success: true, attempt });
};

export const completeAttempt = async (req, res) => {
	const { id } = req.params;
	const shareIds = Array.isArray(req.body?.shareIds) ? req.body.shareIds.map(normStr).filter(Boolean) : [];
	const folderId = normStr(req.body?.folderId);
	const attempt = await UploadAttempt.findByIdAndUpdate(
		id,
		{
			$set: {
				status: 'success',
				endedAt: new Date(),
				progress: 100,
				shareIds,
				...(folderId ? { folderId } : {}),
			},
		},
		{ new: true }
	);
	if (!attempt) return res.status(404).json({ success: false, message: 'Not found' });
	try {
		await redis.set(`attempt:${id}`, JSON.stringify(attempt), 'EX', 60 * 10);
		await redis.set(`uploading:${id}`, 'success', 'EX', 60 * 10);
	} catch (err) {
		logger.error('Redis cache error (completeAttempt):', err);
	}
	return res.status(200).json({ success: true, attempt });
};

export const failAttempt = async (req, res) => {
	const { id } = req.params;
	const msg = normStr(req.body?.errorMessage) || 'Upload failed';
	const attempt = await UploadAttempt.findByIdAndUpdate(
	id,
		{ $set: { status: 'failed', endedAt: new Date(), errorMessage: msg } },
		{ new: true }
	);
	if (!attempt) return res.status(404).json({ success: false, message: 'Not found' });
	// Update Redis cache for failure
	try {
		await redis.set(`attempt:${id}`, JSON.stringify(attempt), 'EX', 60 * 10);
		await redis.set(`uploading:${id}`, 'failed', 'EX', 60 * 10);
	} catch (err) {
		logger.error('Redis cache error (failAttempt):', err);
	}
	return res.status(200).json({ success: true, attempt });
};

export const listAttempts = async (req, res) => {
	const { page = 1, limit = 20, userId, status, scope, folderId } = req.query;
	const q = {};
	if (mongoose.isValidObjectId(userId)) q.userId = userId;
	if (status) q.status = status;
	if (scope === 'file' || scope === 'folder') q.scope = scope;
	if (folderId) q.folderId = normStr(folderId);

	const skip = (Math.max(1, Number(page)) - 1) * Math.max(1, Number(limit));
	const [items, total] = await Promise.all([
		UploadAttempt.find(q)
			.sort({ createdAt: -1 })
			.skip(skip)
			.limit(Math.max(1, Number(limit)))
			.populate('userId', 'email name')
			.lean(),
		UploadAttempt.countDocuments(q),
	]);

	return res.status(200).json({
		success: true,
		page: Number(page),
		limit: Number(limit),
		total,
		pages: Math.ceil(total / Math.max(1, Number(limit))),
		items,
	});
};

export const getAttempt = async (req, res) => {
	const { id } = req.params;
	// Try Redis cache first
	try {
		const cached = await redis.get(`attempt:${id}`);
		if (cached) {
			const attempt = JSON.parse(cached);
			return res.status(200).json({ success: true, attempt });
		}
	} catch (err) {
		logger.error('Redis cache error (getAttempt):', err);
	}
	// Fallback to DB
	const attempt = await UploadAttempt.findById(id).populate('userId', 'email name');
	if (!attempt) return res.status(404).json({ success: false, message: 'Not found' });
	// Cache for future
	try {
		await redis.set(`attempt:${id}`, JSON.stringify(attempt), 'EX', 60 * 10);
	} catch (err) {
		logger.error('Redis cache error (getAttempt set):', err);
	}
	return res.status(200).json({ success: true, attempt });
};