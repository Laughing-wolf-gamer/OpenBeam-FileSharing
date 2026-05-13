import fsExtra from 'fs-extra';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs';
import path from 'path';
import redis from '../../../lib/connectRed.js';
import File from '../../../models/File.model.js';
import { UPLOAD_DIR } from '../../../middleware/uploader.middleware.js';
import logger from '../../../lib/winston.utils.js';
const { ensureDir, readdir, createWriteStream, remove, pathExists } = fsExtra;
export const deleteFolderById = async (req, res) => {
	try {
		const userId = req.user.id;
		const { folderId } = req.params;
		if(!userId) return res.status(400).json({ message: 'User ID is required' });
		
		if (!folderId) return res.status(400).json({ message: 'Missing folderId' });
		const folderPath = path.join(UPLOAD_DIR, folderId);
		if (await fsExtra.pathExists(folderPath)) {	
			await fsExtra.remove(folderPath);
		}
		const folder = await File.deleteMany({
			userId: { $in: [userId] },
			fileId: { $in: [folderId] },
			fileType: { $ne: 'file' },
			dropzoneFile: { $ne: true }// exclude dropzone files from recent uploads list
		});
		const cacheKey = `user_folders:${userId}`;
		await redis.del(cacheKey);
		if (!folder) return res.status(404).json({ message: 'Folder not found' });
		return res.status(200).json({
			success: true,
			message: 'Folder deleted successfully',
			folderId
		});
		
	} catch (error) {
		logger.error('Error in deleteFolderById: ' + error.message);
		return res.status(500).json({ message: 'Internal server error' });
	}
};


export const getFolderTree = async (req, res) => {
	const { folderId } = req.params;
	if (!folderId) return res.status(404).json({success:true, message: 'Missing folderId' });

	const files = await File.find({
		fileId: folderId,
		fileType: { $ne: 'file' },
		dropzoneFile: { $ne: true }, 
	})
	.select('folderPath filename size fileUrl note uploadedAt expiresAt unlockTime isLocked fileType password encrypted sendingEmail shareUrl downloadCount shareCount deleteAfterDownload inactivityDays autoExtend autoExtendThreshold autoExtendBy autoExtendedCount')
	.lean();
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
	const isExpired = sample.expiresAt && new Date() > new Date(sample.expiresAt);
	const maxDownloadCount = sample.maxAccesses || 0;
	const currentAccessCount = (sample.downloadCount || 0) + (sample.shareCount || 0);
	const isMaxAccessReached = maxDownloadCount > 0 && currentAccessCount >= maxDownloadCount;
	if (isExpired || isMaxAccessReached || (sample.deleteAfterDownload && currentAccessCount > 0)) {
		const folderPath = path.join(UPLOAD_DIR, folderId);
		if (await fsExtra.pathExists(folderPath)) {	
			await fsExtra.remove(folderPath);
			await File.deleteMany({
				fileId: { $in: [folderId] },
				fileType: { $ne: 'file' },
				dropzoneFile: { $ne: true }
			});
			const cacheKey = `user_folders:${folderId}`;
			redis.del(cacheKey);
			return res.status(404).json({ message: 'Folder is expired and was removed' });
		}
	}
	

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

export const getAllFolders = async (
	req,
	res
) => {
	const userId = req.user?.id;

	if (!userId) {
		return res.status(400).json({
			message: "User ID is required"
		});
	}

	const cacheKey = `user_folders:${userId}`;

	try {
		const cached =
			await redis.get(cacheKey);

		if (cached) {
			logger.info(
				"CACHE HIT: folders"
			);

			return res.status(200).json(
				JSON.parse(cached)
			);
		}

		logger.info(
			"CACHE MISS: folders"
		);

		const allUserFiles =
			await File.find(
				{
					userId,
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
					sendingEmail: 1,
					shareUrl: 1,
					uploadedAt: 1,
					createdAt: 1
				}
			).lean();

		if (
			allUserFiles.length === 0
		) {
			return res.status(200).json({
				success: true,
				folders: []
			});
		}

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

			const totalSize =
				files.reduce(
					(acc, file) =>
						acc +
						(file.size || 0),
					0
				);

			response.push({
				folderId,

				name:
					sample.folderPath?.split(
						"/"
					)[0] ??
					"Unnamed Folder",

				size: totalSize,

				filesCount:
					files.length,

				shareWith:
					sample.sendingEmail ??
					[],

				shareUrl:
					sample.shareUrl ??
					`${process.env.CLIENT_URL}/download/${folderId}`,

				createdAt:
					sample.uploadedAt ??
					sample.createdAt,

				totalFolderSize:
					totalSize
			});
		}

		const result = {
			success: true,
			message:
				"All folders fetched successfully",
			folders: response
		};

		await redis.set(
			cacheKey,
			JSON.stringify(result),
			"EX",
			60
		);

		return res
			.status(200)
			.json(result);
	} catch (err) {
		logger.error(
			"Error in getAllFolders:",
			err
		);

		return res.status(500).json({
			message:
				"Failed to fetch folders"
		});
	}
};