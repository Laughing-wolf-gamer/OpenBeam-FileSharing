import redis from "../../lib/connectRed.js";
import { deleteManyFilesAndCleanup, deleteOneFileAndCleanup } from "../../lib/fileDeletion.service.js";
import logger from "../../lib/winston.utils.js";
import File from "../../models/File.model.js";

export const updateFileLifecycle = async (req, res) => {
	const userId = req.user.id;
	if(!userId) return res.status(400).json({ message: 'User ID is required' });
	const { id } = req.params;
	if(!id) return res.status(400).json({ message: 'Missing id' });
	const file = await File.findOne({
		fileId: id,
		userId,
		fileType: 'file',
		dropzoneFile: { $ne: true }
	});
	if(!file) return res.status(404).json({ message: 'File not found' });

	if(file.userId && file.userId.toString() !== userId){
		return res.status(403).json({ message: 'Not allowed to modify this file' });
	}

	const fields = [
		'deleteAfterDownload',
		'inactivityDays',
		'autoExtend',
		'autoExtendThreshold',
		'autoExtendBy',
		'maxAccesses'
	];
	const totalAccesses = (file.downloadCount || 0) + (file.shareCount || 0);
	logger.info(`updateFileLifecycle for fileId + shareCount ${file.shareCount}`);
	if(file.maxAccesses && totalAccesses >= file.maxAccesses){
		await deleteOneFileAndCleanup({ file, redis });
		return res.json({ success:true, deleted:true, reason:'maxAccesses reached' });
	}
	if(file.deleteAfterDownload && (file.downloadCount || 0) > 0){
		await deleteOneFileAndCleanup({ file, redis });
		return res.json({ success:true, deleted:true, reason:'deleteAfterDownload already satisfied' });
	}
	let changed = false;
	for(const f of fields){
		if(Object.prototype.hasOwnProperty.call(req.body, f)){
			switch(f){
				case 'deleteAfterDownload':
				case 'autoExtend':
					file[f] = !!req.body[f];
					break;
				case 'inactivityDays':
					file[f] = (req.body[f] === null || req.body[f] === '' || req.body[f] === undefined) ? null : Number(req.body[f]);
					break;
				case 'autoExtendThreshold':
				case 'maxAccesses':
					file[f] = req.body[f] === null || req.body[f] === '' || req.body[f] === undefined ? null : Number(req.body[f]);
					break;
				case 'autoExtendBy':
					file[f] = typeof req.body[f] === 'string' ? req.body[f] : file[f];
					break;
				default:
					file[f] = req.body[f];
			}
			changed = true;
		}
	}

	if(!changed){
		return res.status(400).json({success:false, message: 'No lifecycle fields provided' });
	}
	

	await file.save();
	const updatedFile = await File.findOne({
		fileId: id,
		userId,
		fileType: { $ne: 'folder' },
		dropzoneFile: { $ne: true }
	}).populate('brandingPreset','_id primaryColor backgroundStart backgroundEnd textColor logoUrl backgroundUrl').lean();

	return res.status(200).json({ success:true,message:"File updated successfully", deleted:false, file: updatedFile });
};


export const deleteFileByUniqueId = async (req, res) => {
	try {
		const fileId = req.params.id;
		const uniqueId = req.query.uniqueId;
		if(!fileId) return res.status(400).json({ message: 'Missing fileId' });
		if(!uniqueId) return res.status(400).json({ message: 'Missing uniqueId' });
		try {
			await redis.del(`recent_uploads:${uniqueId}`);
		} catch (error) {
			logger.error('Error clearing recent uploads cache for uniqueId: ', error);
		}
		const fileToDelete = await File.findOne({ uniqueId, fileId }).lean();
		if (!fileToDelete) {
			return res.status(404).json({ message: 'File not found' });
		}
		
		await deleteOneFileAndCleanup({ file: fileToDelete, redis });
		return res.status(200).json({ message: 'File deleted successfully' ,fileId});
	} catch (error) {
		logger.error('Error deleting file: ',error);
		return res.status(500).json({ message: 'Internal server error' });
	}
}


export const deleteFile = async (req, res) => {
	try {
		const userId = req.user.id;
		if(!userId){
			logger.warn('deleteFile: Missing userId in request');
			return res.status(400).json({ message: 'User ID is required' });
		}
		const fileId = req.params.id;
		if(!fileId) {
			logger.warn('deleteFile: Missing fileId in request parameters');
			return res.status(404).json({ message: 'File not found' });
		}
		let file = await File.findOne({
			fileId,
			userId,
			fileType: { $ne: 'folder' },
		}).lean();
		if(!file){
			file = await File.findOne({
				fileId,
				fileType: { $ne: 'folder' },
			}).lean();
		}
		try {
			await Promise.allSettled([
				redis.del(`recent_uploads:${userId}`),
				redis.del(`user_share_files:${userId}`),
				redis.del(`drop_zone_recent:${userId}`),
				deleteOneFileAndCleanup({ file, redis, updateUserSize: true }),
			])
		} catch (error) {
			logger.error('Error clearing recent uploads cache for userId: ', error);
		}
		return res.status(200).json({ message: 'File deleted successfully',fileId });
	} catch (error) {
		logger.error('Error deleting file: ', error);
		res.status(500).json({ message: 'Internal server error' });
	}
}

export const deleteBulkByUniqueId = async(req,res)=>{
	try {
		const { uniqueId } = req.query;
		const { ids } = req.body;
		if (!Array.isArray(ids) || ids.length === 0) {
			return res.status(400).json({ message: 'No file IDs provided.' });
		}
		const files = await File.find({
			fileId: { $in: ids },
			uniqueId: { $in: [uniqueId] },
			fileType: { $ne: 'folder' }
		}).lean();
		try{
			await Promise.all([
				redis.del(`recent_uploads:${uniqueId}`),
				redis.del(`user_share_files:${uniqueId}`),
				deleteManyFilesAndCleanup({ files, redis })
			])
		} catch (error) {
			logger.error('Error clearing recent uploads cache for uniqueId: ', error);
		}
		return res.status(200).json({ message: 'Files deleted successfully',ids });
	} catch (error) {
		logger.error('Error deleting bulk files by uniqueId: ' + error.message);
		return res.status(500).json({ message: 'Internal server error' });
	}
}


export const deleteBulk = async (req, res) => {
	try {
		const userId = req.user.id;
		const { ids } = req.body;
		console.log('deleteBulk called with userId:', userId, 'ids:', ids);
		try {
			await Promise.all([
				redis.del(`recent_uploads:${userId}`),
				redis.del(`user_share_files:${userId}`),
				redis.del(`user_folders:${userId}`),
			])
		} catch (error) {
			logger.error('Error fetching files for bulk delete: ', error);
		}
		if (!Array.isArray(ids) || ids.length === 0) {
			return res.status(400).json({ error: 'No file IDs provided.' });
		}
		const files = await File.find({
			fileId: { $in: ids },
			userId: { $in: [userId] },
			fileType: { $ne: 'folder' },
		}).lean();
		await deleteManyFilesAndCleanup({ files, redis });
		
		return res.status(200).json({ message: 'Files deleted successfully',ids });
	} catch (error) {
		logger.error('Error deleting bulk files: ', error);
		return res.status(500).json({ message: 'Internal server error' });
	}
};