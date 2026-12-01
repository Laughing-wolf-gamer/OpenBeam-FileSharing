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
	const file = await File.findById(id)
		.select('fileId fileType size uploadedBy userId expiresAt sharedWith shareCount downloadCount encrypted isLocked deleteAfterDownload deleteAfterFirstView brandingPreset uploadedAt createdAt')
		.populate('userId','email')
		.lean();
	if(!file) return res.status(404).json({ message: 'File not found' });
	res.status(200).json({ file });
}
export const getAllFiles = async(req,res)=>{
	const {page = 1,limit = 10,keyWord,sortBy = "new",filter: filterQuery} = req.query
	const pageInt = Math.max(1, Number.parseInt(page, 10) || 1);
	const limitInt = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 10));
	const filter = {fileType:{$ne:"folder"}}
	const now = new Date();
	switch(filterQuery){
		case "expired":
			filter.expiresAt = { $lt: now }
			break;
		case "expiring":
			const expiringCutoff = new Date(now);
			expiringCutoff.setDate(expiringCutoff.getDate() + 7);
			filter.expiresAt = { $gte: now, $lte: expiringCutoff }
			break;
		case "recent":
			const recentCutoff = new Date(now);
			recentCutoff.setDate(recentCutoff.getDate() - 7);
			filter.uploadedAt = { $gte: recentCutoff }
			break;
	}
	if (keyWord?.trim()) filter.fileId = keyWord.trim();

	const sort = sortBy === "old"
		? { uploadedAt: 1 }
		: sortBy === "a-z"
			? { fileId: 1 }
			: sortBy === "z-a"
				? { fileId: -1 }
				: { uploadedAt: -1 };

	const skip = (pageInt - 1) * limitInt;
	const files = await File.find(filter)
		.sort(sort)
		.skip(skip)
		.limit(limitInt + 1)
		.populate('userId', 'email')
		.select('fileId size createdAt uploadedAt userId expiresAt uploadedBy sharedWith encrypted')
		.lean();
	const hasMore = files.length > limitInt;
	if (hasMore) files.pop();

	res.status(200).json({
		files,
		pagination: {
			page: pageInt,
			limit:limitInt,
			hasMore,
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

		const pageInt = Math.max(1, Number.parseInt(page, 10) || 1);
		const limitInt = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 10));
		const skip = (pageInt - 1) * limitInt;
		const matchStage = { fileType: "folder" };
		if (keyWord?.trim()) matchStage.fileId = keyWord.trim();

		let sortStage;

		switch (sortBy) {
			case "old":
				sortStage = { createdAt: 1 };
				break;
			case "a-z":
				sortStage = { _id: 1 };
				break;
			case "z-a":
				sortStage = { _id: -1 };
				break;
			case "new":
			default:
				sortStage = { createdAt: -1 };
				break;
		}
		const [result] = await File.aggregate([
			{ $match: matchStage },
			{
				$project: {
					fileId: 1,
					size: 1,
					createdAt: 1,
					uploadedAt: 1,
					expiresAt: 1,
					uploadedBy: 1,
				},
			},
			{
				$group: {
					_id: "$fileId",
					filesCount: { $sum: 1 },
					totalFolderSize: { $sum: { $ifNull: ["$size", 0] } },
					createdAt: { $min: "$createdAt" },
					uploadedAt: { $max: "$uploadedAt" },
					expiresAt: { $min: "$expiresAt" },
					uploadedBy: { $first: "$uploadedBy" },
				},
			},
			{ $sort: sortStage },
			{
				$facet: {
					folders: [{ $skip: skip }, { $limit: limitInt }],
					total: [{ $count: "count" }],
				},
			},
		]).allowDiskUse(true);

		const total = result?.total?.[0]?.count || 0;
		const folders = (result?.folders || []).map((folder) => ({
			folderId: folder._id,
			filesCount: folder.filesCount,
			totalFolderSize: folder.totalFolderSize,
			createdAt: folder.uploadedAt || folder.createdAt,
			uploadedBy: folder.uploadedBy || "Unknown",
			expiresAt: folder.expiresAt || null,
		}));

		return res.status(200).json({
			success: true,
			folders,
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