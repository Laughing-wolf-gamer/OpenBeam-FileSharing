import fsExtra from 'fs-extra';
import path from 'path';

import File from '../models/File.model.js';
import User from '../models/user.model.js';
import logger from './winston.utils.js';
import redisDefault from './connectRed.js';

const { remove, pathExists } = fsExtra;

const getUploadDir = () => process.env.UPLOAD_DIR || path.resolve('uploads');

const getEnvSuffix = () => {
	const env = process.env.NODE_ENV;
	if (env === 'production') return 'prod';
	if (env === 'development') return 'dev';
	return 'dev';
};

const buildRedisKeyVariants = (key) => {
	const suffix = getEnvSuffix();
	return [key, `${suffix}_${key}`];
};

const redisDelSafe = async (redis, keys) => {
	const list = (Array.isArray(keys) ? keys : [keys]).filter(Boolean);
	if (list.length === 0) return;
	try {
		await redis.del(...list);
	} catch (err) {
		logger.warn(`[DELETE][REDIS] Failed deleting keys: ${err.message}`);
	}
};

const redisDelPatternSafe = async (redis, pattern) => {
	if (!pattern) return;
	try {
		const keys = await redis.keys(pattern);
		if (keys && keys.length > 0) await redis.del(...keys);
	} catch (err) {
		logger.warn(`[DELETE][REDIS] Failed deleting pattern ${pattern}: ${err.message}`);
	}
};

const clearRedisCachesForOwners = async ({ redis, userIds, uniqueIds }) => {
	const uids = Array.from(new Set((userIds || []).filter(Boolean).map(String)));
	const qids = Array.from(new Set((uniqueIds || []).filter(Boolean).map(String)));

	for (const id of uids) {
		await redisDelSafe(redis, buildRedisKeyVariants(`recent_uploads:${id}`));
		await redisDelSafe(redis, buildRedisKeyVariants(`drop_zone_recent:${id}`));
		await redisDelSafe(redis, buildRedisKeyVariants(`user_share_files:${id}`));
	}
	for (const id of qids) {
		await redisDelSafe(redis, buildRedisKeyVariants(`recent_uploads:${id}`));
		await redisDelPatternSafe(redis, `user_share_files:${id}:*`);
		await redisDelPatternSafe(redis, `${getEnvSuffix()}_user_share_files:${id}:*`);
	}

	// Some code uses a global key without owner
	await redisDelSafe(redis, buildRedisKeyVariants('user_share_files'));
};

const removeLocalForFile = async (file, uploadDir) => {
	if (!file) return;
	const fp = file.filePath;
	if (!fp) return;
	if (await pathExists(fp)) {
		await remove(fp).catch((e) => {
			logger.warn(`Failed removing file at ${fp}: ${e.message}`);
		});
	}
};

const updateUsersUploadedSize = async (files) => {
	const deltasByUserId = new Map();
	for (const f of files) {
		if (!f?.userId) continue;
		const size = Number(f.size);
		if (!Number.isFinite(size) || size <= 0) continue;
		const key = String(f.userId);
		deltasByUserId.set(key, (deltasByUserId.get(key) || 0) + size);
	}

	for (const [userId, delta] of deltasByUserId.entries()) {
		try {
			const user = await User.findById(userId);
			if (!user) continue;
			user.currentUploadedSize = Math.max(0, (user.currentUploadedSize || 0) - delta);
			await user.save();
		} catch (err) {
			logger.warn(`[DELETE][USER] Failed updating uploaded size for ${userId}: ${err.message}`);
		}
	}
};

export const deleteOneFileAndCleanup = async ({
	file,
	redis = redisDefault,
	uploadDir = getUploadDir(),
	deleteDb = true,
	removeLocal = true,
	updateUserSize = false,
	clearRedis = true,
} = {}) => {
	if (!file) return null;
	const files = [file];
	const forceCleanup = Boolean(deleteDb);
	const shouldRemoveLocal = forceCleanup || removeLocal;
	const shouldClearRedis = forceCleanup || clearRedis;

	if (shouldRemoveLocal) await removeLocalForFile(file, uploadDir);
	if (updateUserSize) await updateUsersUploadedSize(files);
	if (deleteDb && file._id) await File.deleteOne({ _id: file._id });
	if (shouldClearRedis) {
		await clearRedisCachesForOwners({
			redis,
			userIds: [file.userId],
			uniqueIds: [file.uniqueId],
		});
	}
	return file;
};

export const deleteManyFilesAndCleanup = async ({
	files,
	redis = redisDefault,
	uploadDir = getUploadDir(),
	deleteDb = true,
	removeLocal = true,
	updateUserSize = false,
	clearRedis = true,
} = {}) => {
	const list = Array.isArray(files) ? files.filter(Boolean) : [];
	if (list.length === 0) return { deletedCount: 0 };
	const forceCleanup = Boolean(deleteDb);
	const shouldRemoveLocal = forceCleanup || removeLocal;
	const shouldClearRedis = forceCleanup || clearRedis;

	if (shouldRemoveLocal) {
		await Promise.allSettled(list.map((f) => removeLocalForFile(f, uploadDir)));
	}
	if (updateUserSize) {
		await updateUsersUploadedSize(list);
	}
	if (deleteDb) {
		const ids = list.map((f) => f._id).filter(Boolean);
		if (ids.length > 0) {
			await File.deleteMany({ _id: { $in: ids } });
		}
	}
	if (shouldClearRedis) {
		await clearRedisCachesForOwners({
			redis,
			userIds: list.map((f) => f.userId),
			uniqueIds: list.map((f) => f.uniqueId),
		});
	}
	return { deletedCount: list.length };
};

export const deleteFolderByFileIdAndCleanup = async ({
	folderId,
	ownerId,
	redis = redisDefault,
	uploadDir = getUploadDir(),
	deleteDb = true,
	removeLocal = true,
	clearRedis = true,
	ownerCacheKey = 'user_folders',
} = {}) => {
	if (!folderId) return { deletedCount: 0 };
	const forceCleanup = Boolean(deleteDb);
	const shouldRemoveLocal = forceCleanup || removeLocal;
	const shouldClearRedis = forceCleanup || clearRedis;

	if (shouldRemoveLocal) {
		const folderPath = path.join(uploadDir, String(folderId));
		if (await pathExists(folderPath)) {
			await remove(folderPath).catch(() => {});
		}
	}

	let deletedCount = 0;
	if (deleteDb) {
		const res = await File.deleteMany({ fileId: { $in: [folderId] }, fileType: { $ne: 'file' } });
		deletedCount = res?.deletedCount || 0;
	}

	if (shouldClearRedis) {
		if (ownerId) {
			await redisDelSafe(redis, buildRedisKeyVariants(`${ownerCacheKey}:${ownerId}`));
		} else {
			await redisDelPatternSafe(redis, `${ownerCacheKey}:*`);
			await redisDelPatternSafe(redis, `${getEnvSuffix()}_${ownerCacheKey}:*`);
		}
	}

	return { deletedCount };
};
