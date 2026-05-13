import fsExtra from 'fs-extra';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs';
import path from 'path';
import File from "../../../models/File.model.js";
import logger from '../../../lib/winston.utils.js';
import { UPLOAD_DIR } from '../../../middleware/uploader.middleware.js';
import redis from '../../../lib/connectRed.js';
import { buildTree } from '../../../lib/other.utils.js';

export const getRecentFoldersByUniqueId = async (req, res) => {
	try {
		const { uniqueId } = req.query;

		if (!uniqueId) {
			return res.status(400).json({
				message:
					"Unique ID is required"
			});
		}

		const allUserFiles =
			await File.find(
				{
					uniqueId,
					fileType: {
						$ne: "file"
					},
					dropzoneFile: {
						$ne: true
					}
				},
				{
					fileId: 1,
					folderPath: 1,
					size: 1,
					note: 1,
					encrypted: 1,
					fileType: 1,
					password: 1,
					isLocked: 1,
					unlockTime: 1,
					expiresAt: 1,
					sendingEmail: 1,
					shareUrl: 1,
					uploadedAt: 1,
					createdAt: 1,
					updatedAt: 1,
					deleteAfterDownload: 1,
					inactivityDays: 1,
					lastAccessAt: 1,
					autoExtend: 1,
					autoExtendThreshold: 1,
					autoExtendBy: 1,
					autoExtendedCount: 1
				}
			).lean();

		if (
			allUserFiles.length === 0
		) {
			return res.status(404).json({
				message:
					"No folders found for this unique ID"
			});
		}

		/* -------------------------
		   EXPIRY CHECK
		-------------------------- */

		const now = new Date();

		const hasExpiredFile =
			allUserFiles.some(
				(file) =>
					file.expiresAt &&
					new Date(
						file.expiresAt
					) < now
			);

		if (hasExpiredFile) {
			const folderIds = [
				...new Set(
					allUserFiles.map(
						(f) => f.fileId
					)
				)
			];

			/* PARALLEL DELETE */

			await Promise.all(
				folderIds.map(
					async (
						folderId
					) => {
						const folderPath =
							path.join(
								UPLOAD_DIR,
								folderId
							);

						if (
							await fsExtra.pathExists(
								folderPath
							)
						) {
							await fsExtra.remove(
								folderPath
							);
						}
					}
				)
			);

			const deleted =
				await File.deleteMany({
					uniqueId,
					fileType: {
						$ne: "file"
					},
					fileId: {
						$in: folderIds
					}
				});

			logger.info(
				`Deleted ${deleted.deletedCount} expired folders`
			);

			return res.status(404).json({
				message:
					"One or more folders have expired"
			});
		}

		/* -------------------------
		   GROUP FILES
		-------------------------- */

		const folderGroups =
			new Map();

		for (const file of allUserFiles) {
			let group =
				folderGroups.get(
					file.fileId
				);

			if (!group) {
				group = [];

				folderGroups.set(
					file.fileId,
					group
				);
			}

			group.push(file);
		}
		const response = [];

		for (const [
			folderId,
			files
		] of folderGroups) {
			const sample =
				files[0];

			const {
				tree,
				totalSize
			} =
				buildTree(files);

			response.push({
				folderId,

				name:
					sample.folderPath
						?.split("/")[0] ??
					"Unnamed Folder",

				size: totalSize,

				filesCount:
					files.length,

				tree,

				totalFolderSize:
					totalSize,

				note:
					sample.note ?? "",

				encrypted:
					sample.encrypted ?? false,

				fileType:
					sample.fileType ?? false,

				password:
					sample.password ?? false,

				isLocked:
					sample.isLocked ?? false,

				unlockTime:
					sample.unlockTime ?? null,

				expiresAt:
					sample.expiresAt ?? null,

				shareWith:
					sample.sendingEmail ??
					[],

				shareUrl:
					sample.shareUrl ??
					`${process.env.CLIENT_URL}/download/${folderId}`,

				createdAt:
					sample.uploadedAt ??
					sample.createdAt,

				updatedAt:
					sample.updatedAt,

				deleteAfterDownload:
					sample.deleteAfterDownload ??
					false,

				inactivityDays:
					sample.inactivityDays ??
					0,

				lastAccessAt:
					sample.lastAccessAt ??
					null,

				autoExtend:
					sample.autoExtend ??
					false,

				autoExtendThreshold:
					sample.autoExtendThreshold ??
					0,

				autoExtendBy:
					sample.autoExtendBy ??
					0,

				autoExtendedCount:
					sample.autoExtendedCount ??
					0
			});
		}

		return res.status(200).json({
			success: true,
			message:
				"All folders fetched successfully",
			folders: response
		});
	} catch (err) {
		logger.error(
			"Error in getRecentFoldersByUniqueId:",
			err
		);

		return res.status(500).json({
			message:
				"Failed to fetch folders"
		});
	}
};


export const deleteFolderByUniqueId = async (req, res) => {
	try {
		const { folderId } = req.params;
		const { uniqueId } = req.query;
		if (!folderId) return res.status(400).json({ message: 'Missing folderId' });
		try {
			const cacheKey = `user_folders:${uniqueId}`;
			await redis.del(cacheKey);
		} catch (error) {
			logger.error('Error clearing user folders cache for uniqueId: ', error);
		}
		const folderPath = path.join(UPLOAD_DIR, folderId);
		if (await fsExtra.pathExists(folderPath)) {	
			await fsExtra.remove(folderPath);
		}
		const folder = await File.deleteMany({
			fileId: { $in: [folderId] },
			uniqueId:{$in: [uniqueId]},
			fileType: { $ne: 'file' },
			dropzoneFile: { $ne: true }
		});
		if (!folder) return res.status(404).json({ message: 'Folder not found' });
		return res.status(200).json({
			success: true,
			message: 'Folder deleted successfully',
			folderId
		});
	} catch (error) {
		logger.error('Error in deleteFolderByUniqueId: ' + error.message);
		return res.status(500).json({ message: 'Internal server error' });
	}
};
