import "dotenv/config";
import { recordAdminActivity } from '../lib/adminActivity.js';
import mongoose from 'mongoose';
import UploadAttempt from '../models/uploadAttempt.model.js';
import redis from '../lib/connectRed.js';
import logger from '../lib/winston.utils.js';
import User from '../models/user.model.js';

import { readAttribution } from '../lib/visitorAttribution.js';

const PREMIUM_ADVANCED_FEATURES = {
	DELETE_AFTER_DOWNLOAD: 'deleteAfterDownload',
	UNLOCK_TIME: 'unlockTimeLock',
	AUTO_EXTEND: 'autoExtend',
	REQUIRED_ACCESS: 'requiredAccess',
	MAX_ACCESSES: 'maxAccesses',
	INACTIVITY_DAYS: 'inactivityDays',
};

function toPositiveNumber(value) {
	if (value === null || value === undefined || value === '') return null;
	const n = typeof value === 'number' ? value : Number(value);
	if (!Number.isFinite(n) || n <= 0) return null;
	return n;
}

function isPremiumUser(user) {
	if (!user) return false;
	if (user.role === 'admin' || user.role === 'superadmin') return true;
	return Boolean(user.hasActiveSubscription);
}

function isUploadTokenBypassUser(user) {
	if (!user) return false;
	return user.role === 'admin' || user.role === 'superadmin';
}

function getPremiumFeaturesUsedFromAttemptPayload(payload) {
	const features = new Set();
	if (!payload) return [];
	if (payload.deleteAfterDownload) features.add(PREMIUM_ADVANCED_FEATURES.DELETE_AFTER_DOWNLOAD);
	if (payload.isLocked) features.add(PREMIUM_ADVANCED_FEATURES.UNLOCK_TIME);
	if (payload.autoExtend) features.add(PREMIUM_ADVANCED_FEATURES.AUTO_EXTEND);
	if (payload.requiredAccess) features.add(PREMIUM_ADVANCED_FEATURES.REQUIRED_ACCESS);
	if (toPositiveNumber(payload.maxAccesses) != null) features.add(PREMIUM_ADVANCED_FEATURES.MAX_ACCESSES);
	if (toPositiveNumber(payload.inactivityDays) != null) features.add(PREMIUM_ADVANCED_FEATURES.INACTIVITY_DAYS);
	return Array.from(features);
}

function getBaseUploadTokenCost() {
	const raw = process.env.UPLOAD_BASE_TOKEN_COST;
	const n = raw == null ? 0 : Number(raw);
	if (!Number.isFinite(n) || n <= 0) return 0;
	return Math.floor(n);
}

function getPremiumFeatureTokenCost() {
	const raw = process.env.UPLOAD_PREMIUM_TOKEN_COST;
	// Default is 1 token per enabled premium feature (backwards compatible)
	const n = raw == null ? 1 : Number(raw);
	if (!Number.isFinite(n) || n < 0) return 1;
	return Math.floor(n);
}

function getFolderUploadTokenMultiplier() {
	const raw = process.env.UPLOAD_FOLDER_TOKEN_MULTIPLIER;
	// Default: folder uploads use the same token multiplier as normal files
	const n = raw == null ? 1 : Number(raw);
	if (!Number.isFinite(n) || n <= 0) return 1;
	return Math.floor(n);
}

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

function getGuestUploadSessionLimit() {
	const raw = process.env.UPLOAD_GUEST_SESSIONS_PER_24H;
	const n = raw == null ? 10 : Number(raw);
	if (!Number.isFinite(n) || n <= 0) return 10;
	return Math.floor(n);
}

function getGuestUploadSessionWindowSeconds() {
	const raw = process.env.UPLOAD_GUEST_SESSIONS_WINDOW_SECONDS;
	const n = raw == null ? 60 * 60 * 24 : Number(raw);
	if (!Number.isFinite(n) || n <= 0) return 60 * 60 * 24;
	return Math.floor(n);
}

function getUploadMaxFilesByAuth(isAuthed) {
	const maxGuest = (() => {
		const n = Number(process.env.UPLOAD_MAX_FILES_GUEST ?? 3);
		if (!Number.isFinite(n) || n <= 0) return 2;
		return Math.floor(n);
	})();
	const maxAuth = (() => {
		const n = Number(process.env.UPLOAD_MAX_FILES_AUTH ?? 20);
		if (!Number.isFinite(n) || n <= 0) return 2;
		return Math.floor(n);
	})();
	return isAuthed ? maxAuth : maxGuest;
}

export const getUploadLimits = async (req, res) => {
	const isAuthed = Boolean(req.user?.id);
	const baseUploadCost = getBaseUploadTokenCost();
	const premiumFeatureTokenCost = getPremiumFeatureTokenCost();
	const folderTokenMultiplier = getFolderUploadTokenMultiplier();
	const guestSessionsPer24h = getGuestUploadSessionLimit();
	const guestSessionWindowSeconds = getGuestUploadSessionWindowSeconds();
	const guestMaxFilesPerUpload = getUploadMaxFilesByAuth(false);
	const authMaxFilesPerUpload = getUploadMaxFilesByAuth(true);

	let userSummary = null;

	if (isAuthed) {
		try {
			const user = await User.findById(req.user.id)
				.select('role hasActiveSubscription tokenBalance')
				.lean();

			if (user) {
				userSummary = {
					isPremium: isPremiumUser(user),
					hasActiveSubscription: Boolean(user.hasActiveSubscription),
					tokenBalance: Number(user.tokenBalance || 0),
					role: user.role,
				};
			}
		} catch (err) {
			logger.warn('Failed to load user token summary for upload limits: ' + (err?.message || err));
		}
	}

	const requestedScope = req.query.scope === 'folder' ? 'folder' : 'file';
	const totalFiles = Math.max(1, Number.parseInt(req.query.totalFiles, 10) || 1);
	const payloadFeatures = {
		deleteAfterDownload: req.query.deleteAfterDownload === 'true',
		isLocked: req.query.isLocked === 'true',
		autoExtend: req.query.autoExtend === 'true',
		requiredAccess: req.query.requiredAccess === 'true',
		maxAccesses: req.query.maxAccesses,
		inactivityDays: req.query.inactivityDays,
	};
	const premiumFeaturesUsed = getPremiumFeaturesUsedFromAttemptPayload(payloadFeatures);
	const premiumFeatureCount = premiumFeaturesUsed.length;
	const premiumFeatureTokens = premiumFeatureCount * premiumFeatureTokenCost;
	const multiplier = requestedScope === 'folder' ? folderTokenMultiplier : 1;
	const tokensPerFile = Math.max(0, (baseUploadCost + premiumFeatureTokens) * multiplier);
	const estimatedRequiredTokens = tokensPerFile * totalFiles;

	return res.status(200).json({
		success: true,
		guest: {
			sessionsPerWindow: guestSessionsPer24h,
			windowSeconds: guestSessionWindowSeconds,
			windowHours: Number((guestSessionWindowSeconds / 3600).toFixed(2)),
			maxFilesPerUpload: guestMaxFilesPerUpload,
		},
		authenticated: {
			maxFilesPerUpload: authMaxFilesPerUpload,
			tokenSystem: {
				baseUploadTokenCost: baseUploadCost,
				premiumFeatureTokenCost,
				folderTokenMultiplier,
				premiumFeatures: Object.values(PREMIUM_ADVANCED_FEATURES),
			},
			user: userSummary,
			estimate: {
				scope: requestedScope,
				totalFiles,
				premiumFeaturesUsed,
				premiumFeatureCount,
				premiumFeatureTokens,
				tokensPerFile,
				estimatedRequiredTokens,
			},
		},
	});
};

export const startAttempt = async (req, res) => {
	const {
		guestEmail,
		expiresAt,
		recipientEmails,
		files,
		totalBytes,
		note,
		zipMerged,
		userAgent,
		scope,        
		folderId,     
		folderName,   
		uniqueId,
		// premium settings (for token estimation)
		deleteAfterDownload,
		isLocked,
		autoExtend,
		requiredAccess,
		maxAccesses,
		inactivityDays,
	} = req.body;
	const normFiles = toFiles(files);
	const derivedScope =
		scope === 'folder' || folderId
			? 'folder'
			: 'file';

	// File-count limits (guest vs authenticated)
	const isAuthed = Boolean(req.user?.id);
	const limit = getUploadMaxFilesByAuth(isAuthed);

	if (normFiles.length <= 0) {
		return res.status(400).json({ success: false, message: 'No valid files provided' });
	}
	if (Number.isFinite(limit) && normFiles.length > limit) {
		return res.status(403).json({
			success: false,
			code: 'MAX_FILES_LIMIT',
			message: isAuthed
				? `You can upload up to ${limit} file(s) per upload.`
				: `Guests can upload up to ${limit} file(s) per upload. Please sign in to upload more.`,
			meta: { limit, totalFiles: normFiles.length, isAuthenticated: isAuthed },
		});
	}

	// Guest upload session limiter (per unique browser id, 24h window)
	if (!isAuthed) {
		const id = normStr(uniqueId) || normStr(req.headers['x-visitor-id']) || getIp(req);
		if (!id) {
			return res.status(400).json({
				success: false,
				code: 'MISSING_UNIQUE_ID',
				message: 'Missing visitor identifier. Please refresh and try again.',
			});
		}

		const limit24h = getGuestUploadSessionLimit();
		const windowSeconds = getGuestUploadSessionWindowSeconds();
		logger.info(`Guest upload session attempt: id=${id}, limit=${limit24h} per ${windowSeconds} seconds`);
		const key = `rate:guest-upload-sessions:${id}`;
		try {
			const count = await redis.incr(key);
			logger.info(`Guest upload session count for id ${id}: ${count}`);
			if (count === 1) {
				// First session for this id, set expiry for the rolling window
				await redis.expire(key, windowSeconds);
			}
			if (count > limit24h) {
				// If Redis is down and we can't get TTL, default to the full window for retry
				let ttl = -1;
				try {
					ttl = await redis.ttl(key);
				} catch (err) {
					logger.warn('Failed to get TTL for guest upload session key: ' + (err?.message || err));
				}
				const retryAfterSeconds = ttl > 0 ? ttl : windowSeconds;
				res.set('Retry-After', String(retryAfterSeconds));
				return res.status(429).json({
					success: false,
					code: 'GUEST_UPLOAD_SESSION_LIMIT',
					message: `Guest upload limit reached. You can start up to ${limit24h} upload session(s) every ${windowSeconds / 3600} hours. Please try again later or sign in.`,
					meta: {
						limit: limit24h,
						windowSeconds,
						retryAfterSeconds,
						count,
					},
				});
			}
		} catch (err) {
			// If Redis is down, do not block uploads.
			logger.warn('Guest upload session limiter failed (allowing request): ' + (err?.message || err));
		}
	}

	// Token affordability pre-check (applies to all authenticated users except admin-role bypass)
	if (isAuthed) {
		const baseUploadCost = getBaseUploadTokenCost();
		logger.info(`Base upload token cost: ${baseUploadCost} tokens per file`);
		const premiumFeatureTokenCost = getPremiumFeatureTokenCost();
		logger.info(`Premium feature token cost: ${premiumFeatureTokenCost} tokens per feature`);
		let premiumFeatureCount = 0;
		let premiumFeatureTokens = 0;
		let premiumFeaturesUsed = [];
		try {
			premiumFeaturesUsed = getPremiumFeaturesUsedFromAttemptPayload({
				deleteAfterDownload,
				isLocked,
				autoExtend,
				requiredAccess,
				maxAccesses,
				inactivityDays,
			});
			premiumFeatureCount = premiumFeaturesUsed.length;
			premiumFeatureTokens = premiumFeatureCount * premiumFeatureTokenCost;
			logger.info(`Premium features used: ${premiumFeaturesUsed.join(', ')}`);
			logger.info(`Total premium feature tokens: ${premiumFeatureTokens}`);
		} catch {}

		const user = await User.findById(req.user.id)
			.select('role hasActiveSubscription tokenBalance')
			.lean();
		if (!user) {
			return res.status(404).json({ success: false, message: 'User not found' });
		}

		if (!isUploadTokenBypassUser(user) && (baseUploadCost > 0 || premiumFeatureTokens > 0)) {
			const multiplier = derivedScope === 'folder' ? getFolderUploadTokenMultiplier() : 1;
			const tokensPerFile = Math.max(0, (baseUploadCost + premiumFeatureTokens) * multiplier);
			const requiredTokens = tokensPerFile * normFiles.length;
			const tokenBalance = Number(user.tokenBalance || 0);
			if (!Number.isFinite(tokenBalance) || tokenBalance < requiredTokens) {
				return res.status(200).json({
					success: true,
					canUpload: false,
					code: 'INSUFFICIENT_TOKENS',
					message: `Insufficient tokens to upload. Required ${requiredTokens}, available ${Math.max(0, tokenBalance)}.`,
					meta: {
						tokenBalance: Math.max(0, Number.isFinite(tokenBalance) ? tokenBalance : 0),
						requiredTokens,
						missingTokens: Math.max(0, requiredTokens - (Number.isFinite(tokenBalance) ? tokenBalance : 0)),
						tokensPerFile,
						baseUploadCost,
						folderTokenMultiplier: multiplier,
						premiumFeatureTokenCost,
						premiumFeatureCount,
						premiumFeatureTokens,
						premiumFeaturesUsed,
						totalFiles: normFiles.length,
					},
				});
			}
		}
	}

	// Never trust userId coming from client when a token is present
	const effectiveUserId = isAuthed ? req.user.id : req.body?.userId;

	let attribution;
	try {
		attribution = await readAttribution(req);
	} catch {
		logger.warn('Could not load upload attribution');
	}
	const attempt = await UploadAttempt.create({
		attribution,
		authenticated: isAuthed,
		uploadAsSingleArchive: zipMerged === true && req.body.uploadAsSingleArchive === true,
		userId: mongoose.isValidObjectId(effectiveUserId) ? effectiveUserId : undefined,
		uniqueId: normStr(uniqueId),
		expiresAt: expiresAt ? expiresAt : undefined,
		env:process.env.NODE_ENV || 'development',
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
	attempt.set('attribution', undefined);
	try {
		await redis.set(`attempt:${attempt._id}`, JSON.stringify(attempt), 'EX', 60 * 10); // 10 min expiry
		await redis.set(`uploading:${attempt._id}`, 'started', 'EX', 60 * 10);
	} catch (err) {
		logger.error('Redis cache error (startAttempt):', err);
	}

	const usedFeatures = getPremiumFeaturesUsedFromAttemptPayload({ deleteAfterDownload, isLocked, autoExtend, requiredAccess, maxAccesses, inactivityDays });
	if (isAuthed && usedFeatures.length) {
		void recordAdminActivity({ type: 'premium_service_used', userId: req.user.id, resourceId: String(attempt._id), features: usedFeatures });
	}
	return res.status(201).json({ success: true, canUpload: true, attempt });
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
	if (!mongoose.isValidObjectId(id)) return res.status(404).json({ success: false, message: 'Not found' });
	const uniqueId = normStr(req.body?.uniqueId);
	const owner = uniqueId
		? { uniqueId, ...(req.user?.id ? { userId: req.user.id } : { authenticated: { $ne: true } }) }
		: req.user?.id ? { userId: req.user.id } : { authenticated: { $exists: false }, userId: null };
	const verified = {
		_id: id,
		...owner,
		status: 'started',
		$or: [
			{ scope: 'folder', folderMergeVerified: true },
			{ scope: 'file', $expr: { $and: [
				{ $gt: ['$totalFiles', 0] },
				{ $gte: [{ $size: { $ifNull: ['$mergedFileIds', []] } }, { $cond: ['$uploadAsSingleArchive', 1, '$totalFiles'] }] },
			] } },
		],
	};
	const recordedAt = new Date();
	const conversion = await UploadAttempt.findOneAndUpdate(verified, {
		$set: { status: 'success', endedAt: recordedAt, progress: 100, conversionRecordedAt: recordedAt, shareIds },
	}, { new: true });
	const attempt = conversion || await UploadAttempt.findOneAndUpdate(
		{ _id: id, ...owner, status: 'started' },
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
	if (!attempt) {
		const existing = await UploadAttempt.findOne({ _id: id, ...owner, status: 'success' });
		if (existing) return res.json({ success: true, attempt: existing, conversionRecorded: false });
		return res.status(404).json({ success: false, message: 'Not found' });
	}
	try {
		await redis.set(`attempt:${id}`, JSON.stringify(attempt), 'EX', 60 * 10);
		await redis.set(`uploading:${id}`, 'success', 'EX', 60 * 10);
	} catch (err) {
		logger.error('Redis cache error (completeAttempt):', err);
	}
	return res.status(200).json({ success: true, attempt, conversionRecorded: Boolean(conversion) });
};

export const failAttempt = async (req, res) => {
	const { id } = req.params;
	const msg = normStr(req.body?.errorMessage) || 'Upload failed';
	const attempt = await UploadAttempt.findOneAndUpdate(
		{ _id: id, status: 'started' },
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

