import redis from "../../lib/connectRed.js";
import logger from "../../lib/winston.utils.js";
import { UPLOAD_DIR } from "../../middleware/uploader.middleware.js";
import File from "../../models/File.model.js";
import fsExtra from 'fs-extra';
import path from 'path';
import { deleteFolderByFileIdAndCleanup, deleteOneFileAndCleanup } from '../../lib/fileDeletion.service.js';
const { pathExists,remove } = fsExtra
export const getFileById= async(req,res)=>{
	const { id } = req.params;
	if(!id) return res.status(400).json({ message: 'File not found' });
	const file = await File.findById(id).populate('userId','name email').lean();
	if(!file) return res.status(404).json({ message: 'File not found' });
	res.status(200).json({ file });
}
export const getAllFiles = async(req,res)=>{
	const {page = 1,limit = 10,keyWord,sortBy = "new",filter: filterQuery} = req.query
	const pageInt = parseInt(page);
	const limitInt = parseInt(limit);
	const filter = {fileType:{$ne:"folder"}}
	const sort = {}
	if(filterQuery){
		switch(filterQuery){
			case "expired":
				filter.expiresAt = { $lte: new Date() }
				break;
			case "expiring":
				filter.$or = [
					{ expiresAt: { $gt: new Date() } },
					{ expiresAt: null }
				]
				break;
			case "recent":
				const sevenDaysAgo = new Date();
				sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
				filter.createdAt = { $gte: sevenDaysAgo }
				break;
			case "all":
				const thirtyDaysAgo = new Date();
				thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
				filter.createdAt = { $gte: thirtyDaysAgo }
				break;
			default:
				logger.warn(`[REQUEST] Invalid filter value: "${filterQuery}". Defaulting to no filter.`);
				break;
		}
	}
	if(sortBy){
		switch(sortBy){
			case "new":
				sort.createdAt = -1
				break;
			case "old":
				sort.createdAt = 1
				break;
			case "a-z":
				sort.filename = 1
				break;
			case "z-a":
				sort.filename = -1
				break;
			default:
				sort.createdAt = -1
		}
	}
	if (keyWord?.trim()) {
		const keyword = keyWord.trim();

		filter.$or = [
			{ filename: { $regex: keyword, $options: 'i' } },
			{ 'userId.email': { $regex: keyword, $options: 'i' } },
			{
				$expr: {
					$regexMatch: {
						input: { $toString: "$size" },
						regex: keyword,
						options: "i"
					}
				}
			}
		];
	}


	const skip = (pageInt - 1) * limitInt;

	const [files, total] = await Promise.all([
		File.find(filter)
			.sort(sort)
			.skip(skip)
			.limit(limitInt)
			.populate('userId', 'name email')
			.select(
				'filename size createdAt uploadedAt userId expiresAt uploadedBy shareUrl uniqueId'
			),
		File.countDocuments(filter)
	]);
	res.status(200).json({
		files,
		pagination: {
			total,
			page:pageInt,
			limit:limitInt,
			totalPages: Math.ceil(total / limitInt),
		},
	});
}
export const getAllFoldersByTree = async (req, res) => {
	try {
		const {
			page = 1,
			limit = 10,
			keyWord,
			sortBy = "new",
		} = req.query;

		const pageInt = parseInt(page);
		const limitInt = parseInt(limit);
		const skip = (pageInt - 1) * limitInt;

		const matchStage = {
			fileType: { $ne: "file" },
		};

		if (keyWord?.trim()) {
			const keyword = keyWord.trim();

			matchStage.$or = [
				{ filename: { $regex: keyword, $options: "i" } },
				{
					$expr: {
						$regexMatch: {
							input: { $toString: "$size" },
							regex: keyword,
							options: "i",
						},
					},
				},
			];
		}

		let sortStage = {};

		switch (sortBy) {
			case "old":
				sortStage = { createdAt: 1 };
				break;
			case "a-z":
				sortStage = { folderName: 1 };
				break;
			case "z-a":
				sortStage = { folderName: -1 };
				break;
			case "new":
			default:
				sortStage = { createdAt: -1 };
				break;
		}
		const allFolders = await File.find({
			fileType: { $ne: "file" },
		}).lean();
		logger.info(`[REQUEST] Fetch all folders request received. Total folders found: ${allFolders.length}`);
		const [folderResults, totalFoldersResult] = await Promise.all([
			File.aggregate([
				{ $match: matchStage },

				{
					$group: {
						_id: "$fileId",
						folderName: {
							$first: {
								$arrayElemAt: [
									{ $split: ["$folderPath", "/"] },
									0,
								],
							},
						},
						createdAt: { $first: "$createdAt" },
					},
				},

				{ $sort: sortStage },

				{ $skip: skip },

				{ $limit: limitInt },
			]),

			File.aggregate([
				{ $match: matchStage },
				{
					$group: {
						_id: "$fileId",
					},
				},
				{
					$count: "total",
				},
			]),
		]);

		const folderIds = folderResults.map((folder) => folder._id);

		if (folderIds.length === 0) {
			return res.status(200).json({
				success: true,
				folders: [],
				pagination: {
					total: 0,
					page: pageInt,
					limit: limitInt,
					totalPages: 0,
				},
			});
		}

		const allUserFiles = await File.find({
			fileId: { $in: folderIds },
		})
			.populate("userId", "name email")
			.select(
				"filename folderId fileId size createdAt uploadedAt userId expiresAt uploadedBy shareUrl uniqueId filePath folderPath sendingEmail"
			)
			.lean();

		const folderGroups = new Map();

		for (const file of allUserFiles) {
			if (!folderGroups.has(file.fileId)) {
				folderGroups.set(file.fileId, []);
			}

			folderGroups.get(file.fileId).push(file);
		}

		function buildTree(files) {
			const root = [];
			const pathMap = new Map();
			let totalSize = 0;

			const sortedFiles = [...files].sort((a, b) =>
				(a.folderPath || "").localeCompare(b.folderPath || "")
			);

			for (const file of sortedFiles) {
				if (!file.folderPath) continue;

				const pathParts = file.folderPath.split("/");
				let currentPath = "";
				let currentParent = root;

				pathParts.forEach((part, index) => {
					const isLast = index === pathParts.length - 1;

					currentPath = currentPath
						? `${currentPath}/${part}`
						: part;

					if (!pathMap.has(currentPath)) {
						const node = {
							type: isLast ? "file" : "folder",
							name: part,
							...(isLast
								? { size: file.size || 0 }
								: { children: [] }),
						};

						pathMap.set(currentPath, node);
						currentParent.push(node);

						if (isLast) {
							totalSize += file.size || 0;
						}
					}

					if (!isLast) {
						currentParent = pathMap.get(currentPath).children;
					}
				});
			}

			return { tree: root, totalSize };
		}

		const response = [];

		for (const folderMeta of folderResults) {
			const files = folderGroups.get(folderMeta._id) || [];

			if (!files.length) continue;

			const sample = files[0];

			const { tree, totalSize } = buildTree(files);

			response.push({
				folderId: folderMeta._id,
				name:
					sample.folderPath?.split("/")?.[0] ||
					"Unnamed Folder",
				size: totalSize,
				filesCount: files.length,
				shareWith: sample.sendingEmail || [],
				shareUrl:
					sample.shareUrl ||
					`${process.env.CLIENT_URL}/download/${folderMeta._id}`,
				createdAt:
					sample.uploadedAt || sample.createdAt,
				uploadedBy:
					sample.uploadedBy ||
					sample.userId?.email ||
					"Unknown",
				expiresAt: sample.expiresAt || null,
				tree,
				totalFolderSize: totalSize,
			});
		}

		const total = totalFoldersResult[0]?.total || 0;

		return res.status(200).json({
			success: true,
			folders: response,
			pagination: {
				total,
				page: pageInt,
				limit: limitInt,
				totalPages: Math.ceil(total / limitInt),
			},
		});
	} catch (error) {
		logger.error(error);

		return res.status(500).json({
			success: false,
			message: error.message,
		});
	}
};

export const removeFolderById = async(req,res)=>{
	const { folderId } = req.params;
	if (!folderId) return res.status(400).json({ message: 'Missing folderId' });
	await deleteFolderByFileIdAndCleanup({ folderId, redis, uploadDir: UPLOAD_DIR });

	return res.status(200).json({
		success: true,
		message: 'Folder deleted successfully',
		folderId
	});
}

export const removeFileById = async(req,res)=>{
	const fileId = req.params.id;
	logger.info(`[REQUEST] Delete file request received for fileId: ${fileId}`);
	if(!fileId) return res.status(400).json({ message: 'File not found' });
	const file = await File.findById(fileId).lean();
	if(!file) return res.status(404).json({ message: 'File not found' });
	await deleteOneFileAndCleanup({ file, redis, uploadDir: UPLOAD_DIR });
	res.status(200).json({ message: 'File deleted successfully' });
}