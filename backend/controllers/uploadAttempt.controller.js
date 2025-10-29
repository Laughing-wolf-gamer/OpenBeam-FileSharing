import mongoose from 'mongoose';
import UploadAttempt from '../models/uploadAttempt.model.js';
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
    try {
        const {
            userId,
            guestEmail,
            recipientEmails,
            files,
            note,
            zipMerged,
            userAgent,
			scope,        // 'file' | 'folder' (optional)
			folderId,     // optional for folder uploads
			folderName,   // optional for folder uploads
        } = req.body;

        const normFiles = toFiles(files);

		if (normFiles.length === 0) {
			return res.status(400).json({ success: false, message: 'No valid files provided' });
		}
		// Auto-detect scope if not provided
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
            totalBytes: normFiles.reduce((s, f) => s + (f.size || 0), 0),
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

        return res.status(201).json({ success: true, attempt });
    } catch (e) {
        logger.error('startAttempt error:', e);
        return res.status(500).json({ success: false, message: 'Server error', error: e?.message });
    }
};

export const updateProgress = async (req, res) => {
    try {
        const { id } = req.params;
		const pct = Math.max(0, Math.min(100, Number(req.body?.progress) || 0));
		const set = { progress: pct };
		// Optional granular counters (for folder uploads or advanced UIs)
		if (Number.isFinite(Number(req.body?.completedFiles))) set.completedFiles = Number(req.body.completedFiles);
		if (Number.isFinite(Number(req.body?.completedBytes))) set.completedBytes = Number(req.body.completedBytes);
		const attempt = await UploadAttempt.findByIdAndUpdate(id, { $set: set }, { new: true });
        if (!attempt) return res.status(404).json({ success: false, message: 'Not found' });
        return res.status(200).json({ success: true, attempt });
    } catch (e) {
        logger.error('updateProgress error:', e);
        return res.status(500).json({ success: false, message: 'Server error', error: e?.message });
    }
};

export const completeAttempt = async (req, res) => {
    try {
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
        return res.status(200).json({ success: true, attempt });
    } catch (e) {
        logger.error('completeAttempt error:', e);
        return res.status(500).json({ success: false, message: 'Server error', error: e?.message });
    }
};

export const failAttempt = async (req, res) => {
    try {
        const { id } = req.params;
        const msg = normStr(req.body?.errorMessage) || 'Upload failed';
        const attempt = await UploadAttempt.findByIdAndUpdate(
        id,
            { $set: { status: 'failed', endedAt: new Date(), errorMessage: msg } },
            { new: true }
        );
        if (!attempt) return res.status(404).json({ success: false, message: 'Not found' });
        return res.status(200).json({ success: true, attempt });
    } catch (e) {
        logger.error('failAttempt error:', e);
        return res.status(500).json({ success: false, message: 'Server error', error: e?.message });
    }
};

export const listAttempts = async (req, res) => {
    try {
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
    } catch (e) {
        logger.error('listAttempts error:', e);
        return res.status(500).json({ success: false, message: 'Server error', error: e?.message });
    }
};

export const getAttempt = async (req, res) => {
    try {
        const { id } = req.params;
		const attempt = await UploadAttempt.findById(id).populate('userId', 'email name');
        if (!attempt) return res.status(404).json({ success: false, message: 'Not found' });
        return res.status(200).json({ success: true, attempt });
    } catch (e) {
        logger.error('getAttempt error:', e);
        return res.status(500).json({ success: false, message: 'Server error', error: e?.message });
    }
};