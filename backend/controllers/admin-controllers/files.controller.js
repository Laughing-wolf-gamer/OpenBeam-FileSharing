import logger from "../../lib/winston.utils.js";
import { UPLOAD_DIR } from "../../middleware/uploader.middleware.js";
import File from "../../models/File.model.js";
import fsExtra from 'fs-extra';
import path from 'path';
const { pathExists,remove } = fsExtra
export const getAllFiles = async(req,res)=>{
	const {page = 1,limit = 10,keyWord,sortBy = "new"} = req.query
	const pageInt = parseInt(page);
	const limitInt = parseInt(limit);
	const filter = {fileType:{$ne:"folder"}}
	const sort = {}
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

	const [files,total] = await Promise.all([
		File.find(filter).sort(sort).skip(skip).limit(limitInt).populate('userId','name email'),
	  	File.countDocuments(filter)
	])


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

export const getAllFoldersByTree = async(req,res)=>{
	const {page = 1,limit = 10,keyWord,sortBy = "new"} = req.query
	const pageInt = parseInt(page);
	const limitInt = parseInt(limit);
	const filter = {fileType:{$ne:"file"}}
	const sort = {}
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

	const [allUserFiles,total] = await Promise.all([
		File.find(filter).sort(sort).skip(skip).limit(limitInt).populate('userId','name email'),
	  	File.countDocuments(filter)
	])
	// const allUserFiles = await File.find(filter).lean();

	const folderGroups = new Map();

	for (const file of allUserFiles) {
		if (!folderGroups.has(file.fileId)) {
			folderGroups.set(file.fileId, []);
		}
		folderGroups.get(file.fileId).push(file);
	}

	const response = [];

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
						name: part,
						...(isLast ? { size: file.size } : { children: [] })
					};
					pathMap.set(currentPath, node);
					currentParent.push(node);

					if (isLast && file.size) {
						totalSize += file.size;
					}
				}

				if (!isLast) {
					currentParent = pathMap.get(currentPath).children;
				}
			});
		}

		return { tree: root, totalSize };
	}

	for (const [folderId, files] of folderGroups.entries()) {
		const sample = files[0];

		const { tree, totalSize } = buildTree(files);

		response.push({
			folderId,
			name: sample.folderPath?.split('/')?.[0] || 'Unnamed Folder',
			size: totalSize,
			filesCount: files.length,
			shareWith: sample.sendingEmail || [],
			shareUrl: sample.shareUrl || `${process.env.CLIENT_URL}/download/${folderId}`,
			createdAt: sample.uploadedAt || sample.createdAt,
			uploadedBy: sample.uploadedBy || (sample.userId ? sample.userId.email : 'Unknown'),
			expiresAt: sample.expiresAt || null,
			tree,
			totalFolderSize: totalSize,
		});
	}

	res.status(200).json({
		success: true,
		// message: 'All folders fetched successfully',
		folders: response,
		pagination: {
			total,
			page:pageInt,
			limit:limitInt,
			totalPages: Math.ceil(total / limitInt),
		},
	});
}

export const removeFolderById = async(req,res)=>{
	const { folderId } = req.params;
	if (!folderId) return res.status(400).json({ message: 'Missing folderId' });
	const folderPath = path.join(UPLOAD_DIR, folderId);
	if (await pathExists(folderPath)) {
		await remove(folderPath); // This removes the entire folder recursively
		logger.info(`[UPLOADS FOLDER] Entire folder removed: ${folderPath}`);
	}
	// Find the folder by ID
	const folder = await File.deleteMany({ fileId: { $in: [folderId] } });
	if (!folder) return res.status(404).json({ message: 'Folder not found' });
	logger.info(`[DATABASE] Folder records deleted for folderId: ${folderId}`);
	res.status(200).json({
		success: true,
		message: 'Folder deleted successfully',
		folderId
	});
}

export const removeFileById = async(req,res)=>{
	const fileId = req.params.id;
	if(!fileId) return res.status(400).json({ message: 'File not found' });
	const file = await File.findByIdAndDelete(fileId);
	if(!file) return res.status(404).json({ message: 'File not found' });
	await remove(file.filePath);
	res.status(200).json({ message: 'File deleted successfully' });
}