import "dotenv/config"
import redis from "../connectRed.js"
import fsExtra from "fs-extra"
import path from "path"
import fs from "fs"
import { pipeline } from "stream/promises"
import { createHash } from "crypto"
import logger from "../winston.utils.js"
import File from "../../models/File.model.js"
import User from "../../models/user.model.js"
import ToolCreditUsage from "../../models/toolCreditUsage.model.js"
import { fillTemplate, getExpiresTime, getSettingsFull } from "../other.utils.js"
import { DEFAULT_FREE_TOKEN_GRANT } from "../tokenCredits.js"
import bcrypt from "bcryptjs"
import { sendEmail } from "../email.controller.js"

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

function getPremiumFeaturesUsed(payload) {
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

function isPremiumUser(user) {
	if (!user) return false;
	if (user.role === 'admin' || user.role === 'superadmin') return true;
	return Boolean(user.hasActiveSubscription);
}

function isUploadTokenBypassUser(user) {
	if (!user) return false;
	return user.role === 'admin' || user.role === 'superadmin';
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

function isFolderUploadPayload(payload) {
	if (!payload) return false;
	if (payload.scope === 'folder') return true;
	if (payload.isFolderUpload) return true;
	if (payload.fileType === 'folder') return true;
	return false;
}
export async function sendNotifications({
	emails,
	fileRecord
}) {
	if (!emails?.length){
		return;
	}
	logger.info(`Sending notifications to: ${emails.join(', ')} for file: ${fileRecord.filename}`)
	const{branding,emailTemplate} = await getSettingsFull();
	const{downloadNotificationEmail} = emailTemplate;
	const data = {
		filename: `${fileRecord.filename}`,
		link: `${process.env.CLIENT_URL}/download/${fileRecord.fileId}`,
		note: `${fileRecord.note}`,
		scheduledtime: fileRecord.expiresAt ? `${new Date(fileRecord.expiresAt).toLocaleString()}` : 'Scheduled Time',
		copyright: `${branding.copyright}`,
	};
	const jobs = emails.map(
		email =>
			sendEmail(
				email,
				`File Uploaded: ${fileRecord.filename}`,
				"",
				fillTemplate(
					downloadNotificationEmail,
					data
				)
			)
	)

	await Promise.allSettled(jobs)
}
export async function createFileRecord({
	payload,
	finalFilePath,
	finalFilename,
	contentHash,
	actualSize,
	payloaduserId,
	userId
}) {
	// Premium gating (either active subscription OR spend tokens per enabled premium feature)
	// Locked premium settings: unlock time, auto-extend, required access, max accesses, inactivity days
	let chargedTokens = 0;
	if (userId) {
		const premiumFeaturesUsed = getPremiumFeaturesUsed(payload);
		const baseUploadCost = getBaseUploadTokenCost();
		const premiumFeatureTokenCost = getPremiumFeatureTokenCost();
		if (premiumFeaturesUsed.length > 0 || baseUploadCost > 0) {
			const user = await User.findById(userId).select('role hasActiveSubscription tokenBalance tokensSpent').lean(false);
			if (!user) {
				const err = new Error('User not found');
				err.statusCode = 404;
				throw err;
			}
			if (!isUploadTokenBypassUser(user)) {
				const premiumTokens = premiumFeaturesUsed.length * premiumFeatureTokenCost;
				const baseCost = baseUploadCost + premiumTokens;
				const multiplier = isFolderUploadPayload(payload) ? getFolderUploadTokenMultiplier() : 1;
				const cost = baseCost * multiplier; // per-file cost
				const insufficientTokensError = (current) => {
					const costMsg = baseUploadCost > 0 && premiumFeaturesUsed.length > 0
						? `${baseUploadCost} upload token(s) + ${premiumTokens} premium token(s)`
						: baseUploadCost > 0
							? `${baseUploadCost} upload token(s)`
							: `${premiumTokens} premium token(s)`;
					const multMsg = multiplier > 1 ? ` (x${multiplier} folder multiplier)` : '';
					const featureMsg = premiumFeaturesUsed.length > 0
						? ` Premium features used: ${premiumFeaturesUsed.join(', ')}`
						: '';
					const err = new Error(
						`This upload requires ${cost} token(s) (${costMsg})${multMsg} (missing ${Math.max(0, cost - current)}).` +
						featureMsg +
						' Buy tokens or subscribe to continue.'
					);
					err.statusCode = 402;
					err.code = 'INSUFFICIENT_TOKENS';
					return err;
				};
				let currentUser = user;
				let freeTokensUsed = 0;
				let charged = cost === 0;
				for (let attempt = 0; attempt < 5 && !charged; attempt += 1) {
					const current = Number(currentUser.tokenBalance ?? DEFAULT_FREE_TOKEN_GRANT);
					if (!Number.isFinite(current) || current < cost) {
						throw insufficientTokensError(Math.max(0, Number.isFinite(current) ? current : 0));
					}
					const tokensSpentBefore = Number(currentUser.tokensSpent || 0);
					freeTokensUsed = Math.min(cost, Math.max(0, DEFAULT_FREE_TOKEN_GRANT - tokensSpentBefore));
					const update = await User.updateOne(
						{
							_id: userId,
							$expr: {
								$gte: [
									{ $ifNull: ['$tokenBalance', DEFAULT_FREE_TOKEN_GRANT] },
									cost,
								],
							},
							$or: [
								{ tokensSpent: tokensSpentBefore },
								{ tokensSpent: null },
							],
						},
						[{
							$set: {
								tokenBalance: {
									$subtract: [
										{ $ifNull: ['$tokenBalance', DEFAULT_FREE_TOKEN_GRANT] },
										cost,
									],
								},
								tokensSpent: {
									$add: [{ $ifNull: ['$tokensSpent', 0] }, cost],
								},
							},
						}]
					);
					if (update.modifiedCount === 1) {
						charged = true;
						break;
					}
					currentUser = await User.findById(userId)
						.select('tokenBalance tokensSpent')
						.lean(false);
					if (!currentUser) {
						const err = new Error('User not found');
						err.statusCode = 404;
						throw err;
					}
				}
				if (!charged) {
					const err = new Error('Unable to charge tokens due to concurrent account updates. Please retry.');
					err.statusCode = 409;
					throw err;
				}
				chargedTokens = cost;
				if (freeTokensUsed > 0) {
					const tools = [
						...(baseUploadCost > 0 ? ['file-upload'] : []),
						...premiumFeaturesUsed,
					];
					try {
						await ToolCreditUsage.create({
							userId,
							tokenCost: cost,
							freeTokensUsed,
							tools,
							uploadType: isFolderUploadPayload(payload) ? 'folder' : 'file',
						});
					} catch (error) {
						logger.error('Failed to record free-credit tool usage:', error);
					}
				}
				redis.del(`user:${userId}`).catch(() => {});
			}
		}
	} else {
		// Guests cannot set premium-only fields
		if (payload) {
			payload.deleteAfterDownload = false;
			payload.isLocked = false;
			payload.unlockTime = null;
			payload.autoExtend = false;
			payload.autoExtendThreshold = 5;
			payload.autoExtendBy = '1d';
			payload.requiredAccess = false;
			payload.maxAccesses = null;
			payload.inactivityDays = null;
		}
	}

	let expiresAt = null;
	if (payload?.expiresAt) {
		try {
			expiresAt = getExpiresTime(payload.expiresAt);
		} catch (err) {
			logger.warn(
				`Invalid expiresAt value for fileId=${payload?.fileId}: ${String(payload.expiresAt)} (${err?.message || err})`
			);
			expiresAt = new Date(Date.now() + 60 * 60 * 1000);// default to 1 hour if invalid
		}
	}
	const isWorkspaceFile = Boolean(payload?.workspaceId);
	if (isWorkspaceFile) {
		expiresAt = null;
	}

	const hashedPassword =
		payload.password
			? await bcrypt.hash(
					payload.password,
					10
			  )
			: ""

	const normalizedMaxAccesses = toPositiveNumber(payload?.maxAccesses);
	const normalizedInactivityDays = toPositiveNumber(payload?.inactivityDays);
	const normalizedRequiredAccess = Boolean(payload?.requiredAccess);
	const normalizedIsLocked = Boolean(payload?.isLocked);
	const normalizedAutoExtend = Boolean(payload?.autoExtend);

	const fileRecordPayload = {
		fileId: payload.fileId,
		uploadedBy: payload.uploadedBy || '',
		filename: finalFilename,
		filePath: finalFilePath,
		size: actualSize,
		originalSize:payload.size || actualSize,
		shareUrl: `${process.env.CLIENT_URL}/download/${payload.fileId}`,
		fileUrl: `${process.env.API_URL}/api/files/${path.basename(finalFilePath)}`,
		downloadCount: 0,
		encrypted: payload.encrypted ?? false,
		password: hashedPassword,
		userId: payload.dropzoneFile ? payloaduserId : userId ? userId : null,
		uniqueId: userId ? null : payload.uniqueId,
		note: payload.note || '',
		sendingEmail: payload.sendingEmail && payload.sendingEmail.length > 0 ? payload.sendingEmail : [],
		uploadedAt: payload.createdAt ? new Date(payload.createdAt) : new Date(),
		expiresAt: expiresAt ? new Date(expiresAt) : null,
		isLocked: userId ? normalizedIsLocked : false,
		unlockTime: userId && normalizedIsLocked ? (payload.unlockTime || null) : null,
		fileType: payload?.fileType || 'file',
		folderPath: payload?.folderPath || undefined,
		contentHash,
		deleteAfterDownload: isWorkspaceFile ? false : payload.deleteAfterDownload,
		inactivityDays: isWorkspaceFile ? null : (userId ? normalizedInactivityDays : null),
		autoExtend: userId ? normalizedAutoExtend : false,
		autoExtendThreshold: userId && normalizedAutoExtend ? (toPositiveNumber(payload.autoExtendThreshold) ?? 5) : 5,
		autoExtendBy: userId && normalizedAutoExtend ? (payload.autoExtendBy || '1d') : '1d',
		lastAccessAt: new Date(),
		maxAccesses: isWorkspaceFile ? null : (userId ? normalizedMaxAccesses : null),
		requiredAccess: userId ? normalizedRequiredAccess : false,
		dropZoneProxyUserId: payload.dropZoneProxyUserId || null,
		dropzoneFile: payload.dropzoneFile || false,
		workspaceId: payload.workspaceId || null,
		workspaceSectionId: payload.workspaceSectionId || null,
		workspacePinned: Boolean(payload.workspacePinned),
		workspaceReviewStatus: payload.workspaceReviewStatus || 'needs-review',
		workspaceOrderIndex: Number.isFinite(Number(payload.workspaceOrderIndex)) ? Number(payload.workspaceOrderIndex) : 0,
	};
	const fileRecord = await File.create(fileRecordPayload);
	if(!payload?.willMergeZip && !payload?.dropzoneFile && fileRecordPayload.fileType !== 'folder'){
		const sendingEmails = payload?.sendingEmail?.length > 0 ? payload.sendingEmail : [payload.uploadedBy];
		sendNotifications({
			emails: sendingEmails,
			fileRecord,		
		})
	}
	return fileRecord;
}

export async function rewardReferralForFirstUpload(userId, fileRecord) {
	if (!userId || !fileRecord || fileRecord.fileType !== 'file' || Number(fileRecord.size) < 1024 * 1024) return;
	if (String(fileRecord.userId) !== String(userId)) return;
	if (await File.countDocuments({ userId, fileType: 'file' }) !== 1) return;

	const referredUser = await User.findById(userId).select('referredBy').lean();
	const referrerId = referredUser?.referredBy;
	if (!referrerId || String(referrerId) === String(userId)) return;

	const result = await User.updateOne(
		{ _id: referrerId, referralRewardedUsers: { $ne: userId } },
		{ $addToSet: { referralRewardedUsers: userId }, $inc: { tokenBalance: 5 } }
	);
	if (result.modifiedCount === 1) {
		await User.updateOne(
			{ _id: userId, referredBy: referrerId },
			{ $set: { referralRewardedAt: new Date() } }
		);
	}
}

export async function trackChunkUpload({ fileId, chunkNumber, totalChunks, filename, userId }) {
	// Add chunk number to Redis set
	await redis.sadd(`upload:${fileId}:chunks`, chunkNumber);

	// Update metadata in Redis hash
	const metaUpdates = {};
	if (totalChunks) metaUpdates.totalChunks = totalChunks;
	if (filename) metaUpdates.filename = filename;
	if (userId) metaUpdates.userId = userId;
	if (Object.keys(metaUpdates).length > 0) {
		await redis.hset(`upload:${fileId}:meta`, metaUpdates);
	}

	// Return the number of uploaded chunks and meta
	const uploadedChunks = await redis.scard(`upload:${fileId}:chunks`);
	const meta = await redis.hgetall(`upload:${fileId}:meta`);
	return { uploadedChunks, meta };
}
export async function updateRecentUploadsCache(userId, fileRecord, keyPrefix) {
	try {
		const key = `${keyPrefix}:${userId}`;
		const cached = await redis.get(key);

		let files = [];
		if (cached) {
			files = JSON.parse(cached);
			files = files.filter(file => file.fileId !== fileRecord.fileId);
		}
		files.unshift(fileRecord);
		await redis.set(key, JSON.stringify(files), "EX", 60);// cache for 1 minute
	} catch (err) {
		logger.error("Redis cache error:", err);
	}
}
export async function updateMultipleFiles(userId,files,keyPrefix) {
	try {
		const key = `${keyPrefix}:${userId}`;
		const cached = await redis.get(key);
		let existingFiles = [];
		if (cached) {
			existingFiles = JSON.parse(cached);
			const existingFileIds = new Set(existingFiles.map(file => file.fileId));
			files.forEach(file => {
				if (!existingFileIds.has(file.fileId)) {
					existingFiles.unshift(file);
				}
			});
		} else {
			existingFiles = files;
		}
		await redis.set(key, JSON.stringify(existingFiles), "EX", 60);// cache for 1 minute
		logger.info(`Updated cache for ${key} with ${files.length} files (total in cache: ${existingFiles.length})`);
	} catch (error) {
		logger.error("Error updating multiple files:", error);
	}
}
export async function cleanupChunksSafe(
	chunkDir,
	lockPath
) {
	try {
		await fsExtra.rm(
			chunkDir,
			{
				recursive: true,
				force: true
			}
		)

		await fsExtra.remove(lockPath)
	} catch (err) {
		logger.error(
			"Cleanup failed:",
			err.message
		)
	}
}
export async function mergeChunksStream({
	chunkDir,
	chunkFiles,
	finalFilePath
}) {
	const hash = createHash("sha256")

	const writeStream = fs.createWriteStream(
		finalFilePath,
		{
			flags: "w",
			highWaterMark: 1024 * 1024
		}
	)

	for (const chunk of chunkFiles) {
		const chunkPath = path.join(chunkDir, chunk)

		const readStream = fs.createReadStream(
			chunkPath,
			{
				highWaterMark: 1024 * 1024
			}
		)

		readStream.on(
			"data",
			data => hash.update(data)
		)

		await pipeline(
			readStream,
			writeStream,
			{ end: false }
		)
	}

	await new Promise(resolve =>
		writeStream.end(resolve)
	)

	return hash.digest("hex")
}
export async function calculateExpectedSize(chunkDir, chunkFiles) {
	const stats = await Promise.all(
		chunkFiles.map(file =>
			fsExtra.stat(path.join(chunkDir, file))
		)
	)

	return stats.reduce(
		(sum, stat) => sum + stat.size,
		0
	)
}
export async function acquireMergeLock(fileId) {
	const lockKey = `merge_lock:${fileId}`

	const lock = await redis.set(
		lockKey,
		"1",
		"NX",
		"EX",
		600
	)

	if (!lock) {
		throw new Error("Merge already running")
	}

	return lockKey
}
