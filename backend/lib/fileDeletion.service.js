import fsExtra from 'fs-extra';
import path from 'path';

import File from '../models/File.model.js';
import User from '../models/user.model.js';
import logger from './winston.utils.js';
import redisDefault from './connectRed.js';

const { remove, pathExists } = fsExtra;

const getUploadDir = () => process.env.UPLOAD_DIR || path.resolve('uploads');
const buildRedisKeyVariants = (key) => {
	return [key, `${key}`];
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
		logger.info(`Clearing Redis caches for user ${id}`);
		await redisDelSafe(redis, `recent_uploads:${id}`);
		await redisDelSafe(redis, `drop_zone_recent:${id}`);
		await redisDelSafe(redis, `user_share_files:${id}`);
		await redisDelPatternSafe(redis, `user_share_files:${id}:*`);
	}
	for (const id of qids) {
		logger.info(`Clearing Redis caches for uniqueId ${id}`);
		await redisDelSafe(redis, `recent_uploads:${id}`);
		await redisDelPatternSafe(redis, `user_share_files:${id}:*`);
	}

	// Some code uses a global key without owner
	await redisDelSafe(redis, 'user_share_files');
};

const getLocalPathCandidates = (filePath, uploadDir) => {
	if (!filePath) return [];
	const fp = String(filePath);
	if (path.isAbsolute(fp)) return [fp];
	return [fp, path.resolve(uploadDir, fp)];
};

const resolveExistingLocalPath = async (filePath, uploadDir) => {
	const candidates = getLocalPathCandidates(filePath, uploadDir);
	for (const candidate of candidates) {
		if (await pathExists(candidate)) return candidate;
	}
	return null;
};

const hydrateFilePathsForLocalDeletion = async (files) => {
	const list = Array.isArray(files) ? files.filter(Boolean) : [];
	const idsToHydrate = list
		.filter((f) => f && !f.filePath && f._id)
		.map((f) => String(f._id));

	const uniqueIds = Array.from(new Set(idsToHydrate));
	if (uniqueIds.length === 0) return list;

	let docs = [];
	try {
		docs = await File.find({ _id: { $in: uniqueIds } })
			.select({ filePath: 1 })
			.lean();
	} catch (err) {
		logger.warn(`[DELETE][DB] Failed hydrating filePath for local deletion: ${err.message}`);
		return list;
	}

	const filePathById = new Map(docs.map((d) => [String(d._id), d.filePath]));
	return list.map((f) => {
		if (!f || f.filePath || !f._id) return f;
		const hydratedPath = filePathById.get(String(f._id));
		if (!hydratedPath) return f;
		return { ...f, filePath: hydratedPath };
	});
};

const removeLocalForFile = async (file, uploadDir) => {
	if (!file) {
		logger.warn('No file provided for local removal');
		return;
	}
	const fp = file.filePath;
	logger.info(`Attempting to remove local file for ${file?._id}: ${fp}`);
	if (!fp) return;
	const resolved = await resolveExistingLocalPath(fp, uploadDir);
	if (!resolved) {
		logger.warn(`File path does not exist for removal: ${fp}`);
		return;
	}
	await remove(resolved).catch((e) => {
		logger.warn(`Failed removing file at ${resolved}: ${e.message}`);
	});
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
	let localPathToDelete = null;

	try {
		if (shouldRemoveLocal) {
			const [hydrated] = await hydrateFilePathsForLocalDeletion([file]);
			localPathToDelete = await resolveExistingLocalPath((hydrated || file)?.filePath, uploadDir);
		}
	} catch (err) {
		logger.warn(`[DELETE][LOCAL] Failed resolving local path: ${err.message}`);
	}

	try {
		if (updateUserSize) await updateUsersUploadedSize(files);
	} catch (err) {
		logger.warn(`[DELETE][USER] Failed updating uploaded size: ${err.message}`);
	}

	try {
		if (deleteDb && file._id) await File.deleteOne({ _id: file._id });
	} catch (err) {
		logger.warn(`[DELETE][DB] Failed deleting DB file ${file?._id}: ${err.message}`);
	}

	try {
		if (shouldRemoveLocal && localPathToDelete) {
			await remove(localPathToDelete).catch((e) => {
				logger.warn(`Failed removing file at ${localPathToDelete}: ${e.message}`);
			});
		}
	} catch (err) {
		logger.warn(`[DELETE][LOCAL] Failed removing local file: ${err.message}`);
	}

	try {
		if (shouldClearRedis) {
			await clearRedisCachesForOwners({
				redis,
				userIds: [file.userId],
				uniqueIds: [file.uniqueId],
			});
		}
	} catch (err) {
		logger.warn(`[DELETE][REDIS] Failed clearing redis: ${err.message}`);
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
	let localPathsToDelete = [];
	let hydratedList = list;

	try {
		if (shouldRemoveLocal) {
			hydratedList = await hydrateFilePathsForLocalDeletion(list);
			const resolved = await Promise.all(
				hydratedList.map((f) => resolveExistingLocalPath(f?.filePath, uploadDir))
			);
			localPathsToDelete = resolved.filter(Boolean);
		}
	} catch (err) {
		logger.warn(`[DELETE][LOCAL] Failed resolving local paths: ${err.message}`);
	}

	try {
		if (updateUserSize) await updateUsersUploadedSize(list);
	} catch (err) {
		logger.warn(`[DELETE][USER] Failed updating uploaded size: ${err.message}`);
	}

	try {
		if (deleteDb) {
			const ids = list.map((f) => f._id).filter(Boolean);
			if (ids.length > 0) await File.deleteMany({ _id: { $in: ids } });
		}
	} catch (err) {
		logger.warn(`[DELETE][DB] Failed deleting DB files: ${err.message}`);
	}

	try {
		if (shouldRemoveLocal && localPathsToDelete.length > 0) {
			for (const localPath of localPathsToDelete) {
				await remove(localPath).catch((e) => {
					logger.warn(`Failed removing file at ${localPath}: ${e.message}`);
				});
			}
		}
	} catch (err) {
		logger.warn(`[DELETE][LOCAL] Failed removing local files: ${err.message}`);
	}

	try {
		if (shouldClearRedis) {
			await clearRedisCachesForOwners({
				redis,
				userIds: hydratedList.map((f) => f.userId),
				uniqueIds: hydratedList.map((f) => f.uniqueId),
			});
		}
	} catch (err) {
		logger.warn(`[DELETE][REDIS] Failed clearing redis: ${err.message}`);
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
			await redisDelPatternSafe(redis, `${ownerCacheKey}:*`);
		}
	}

	return { deletedCount };
};
