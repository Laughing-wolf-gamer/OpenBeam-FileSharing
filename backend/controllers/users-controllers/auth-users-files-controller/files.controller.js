import redis from "../../../lib/connectRed.js";
import { deleteOneFileAndCleanup } from "../../../lib/fileDeletion.service.js";
import { updateMultipleFiles } from "../../../lib/Merge-Helpers/mergeChunksController.js";
import logger from "../../../lib/winston.utils.js";
import File from "../../../models/File.model.js";
import { fileHistoryPipeline } from '../../../lib/fileHistoryList.js';
import User from "../../../models/user.model.js";

export const getUsersShareFiles = async (req, res) => {
	try {
		const userId = req.user.id;

		if (!userId) {
			logger.warn(
				"getUsersShareFiles: Missing userId in request"
			);

			return res.status(400).json({
				message: "User ID is required",
			});
		}

		const {
			page = 1,
			limit = 10,
			keyword,
			sortBy = "createdAt",
			sortDirection = "desc",
			dateRangeStart,
			dateRangeEnd,
			fileType,
			sizeRangeMin,
			sizeRangeMax,
		} = req.query;

		const pageInt = Math.max(1, Math.min(10000, parseInt(page, 10) || 1));
		const limitInt = Math.max(1, Math.min(100, parseInt(limit, 10) || 10));

		const filter = {
			userId,
			fileType: { $ne: "folder" },
			dropzoneFile: { $ne: true },
		};

		/* KEYWORD */

		if (keyword?.trim()) {
			const currentKeyword = keyword.trim();

			filter.$or = [
				{
					filename: {
						$regex: currentKeyword,
						$options: "i",
					},
				},
				{
					$expr: {
						$regexMatch: {
							input: {
								$toString: "$size",
							},
							regex: currentKeyword,
							options: "i",
						},
					},
				},
			];
		}

		/* FILE TYPE */

		if (fileType && fileType !== "all") {
			filter.fileType = {
				$regex: `^${fileType}`,
				$options: "i",
			};
		}

		/* DATE RANGE */

		if (dateRangeStart || dateRangeEnd) {
			filter.createdAt = {};

			if (dateRangeStart) {
				filter.createdAt.$gte =
					new Date(dateRangeStart);
			}

			if (dateRangeEnd) {
				filter.createdAt.$lte =
					new Date(dateRangeEnd);
			}
		}

		/* SIZE RANGE */

		if (sizeRangeMin || sizeRangeMax) {
			filter.size = {};

			if (sizeRangeMin) {
				filter.size.$gte =
					Number(sizeRangeMin);
			}

			if (sizeRangeMax) {
				filter.size.$lte =
					Number(sizeRangeMax);
			}
		}

		/* SORT */

		const sort = {
			[['filename', 'size', 'downloadCount', 'createdAt'].includes(sortBy) ? sortBy : 'createdAt']:
				sortDirection === "asc" ? 1 : -1,
		};

		/* FETCH FILES */
		if (req.query.includeHistory === 'true') {
			if (req.query.status === 'expired') filter.status = 'expired';
			if (req.query.status === 'active,expired') filter.status = { $in: ['active', 'expired'] };
			const [result] = await File.aggregate(fileHistoryPipeline({ userId, filter, sort, page: pageInt, limit: limitInt }));
			const total = result?.count?.[0]?.total || 0;
			return res.status(200).json({ success: true, files: result?.files || [], pagination: { total, page: pageInt, limit: limitInt, totalPages: Math.ceil(total / limitInt) } });
		}

		const files = await File.find(filter)
			.sort(sort)
			.skip((pageInt - 1) * limitInt)
			.limit(limitInt)
			.populate("userId")
			.lean();

		const total = await File.countDocuments(
			filter
		);

		return res.status(200).json({
			success: true,
			message: "Files fetched successfully",

			files,

			pagination: {
				total,
				page: pageInt,
				limit: limitInt,
				totalPages: Math.ceil(
					total / limitInt
				),
			},
		});
	} catch (error) {
		logger.error(
			`getUsersShareFiles error: ${error.message}`
		);

		return res.status(500).json({
			success: false,
			message: "Internal server error",
		});
	}
};


export const getShareFile = async (req, res) => {
    const { id } = req.params;
    const share = await File.findOne({
		fileId: id,
		fileType: { $ne: 'folder' },
		dropzoneFile: { $ne: true }// exclude dropzone files from recent uploads list
	}).populate('brandingPreset','primaryColor backgroundStart backgroundEnd textColor logoUrl backgroundUrl');
    if (!share) {
		logger.warn(`getShareFile: File with id ${id} not found`);
        return res.status(404).json({ message: 'File not found' });
    }

    if (share.expiresAt && new Date() > new Date(share.expiresAt)) {
		logger.info(`getShareFile: File with id ${id} has expired and will be removed`);
		await deleteOneFileAndCleanup({ file: share, redis });
        return res.status(404).json({ message: 'File has expired and was removed' });
    }

	const nowShare = new Date();
	if(share.inactivityDays && share.lastAccessAt){
		const inactiveMs = nowShare - new Date(share.lastAccessAt);
		if(inactiveMs > share.inactivityDays * 24*60*60*1000){
			await deleteOneFileAndCleanup({ file: share, redis });
			return res.status(404).json({ message: 'File removed after inactivity' });
		}
	}
	if(share.autoExtend && share.expiresAt){
		logger.info(`getShareFile: Checking auto-extend for file ${id}. Expires at ${share.expiresAt}, auto-extend threshold ${share.autoExtendThreshold} total accesses, auto-extend by ${share.autoExtendBy}, current share count ${share.shareCount}, download count ${share.downloadCount}, auto-extended count ${share.autoExtendedCount}`);
		const remainingMs = new Date(share.expiresAt) - nowShare;
		const totalLifetimeMs = (new Date(share.expiresAt) - new Date(share.uploadedAt));
		if(totalLifetimeMs > 0 && remainingMs / totalLifetimeMs < 0.25 && share.autoExtendedCount < 3){
			if((share.downloadCount + share.shareCount) >= share.autoExtendThreshold){
				try {
					const newExpire = getExpiresTime(share.autoExtendBy);
					share.expiresAt = new Date(newExpire);
					share.autoExtendedCount += 1;
				} catch(e){ logger.warn('Auto-extend failed '+e.message); }
			}
		}
	}
	var gracesharePeriod = share.lastAccessAt ? (nowShare - new Date(share.lastAccessAt)) < 5*1000 : false;
	var maxGraceShareCount = gracesharePeriod ? 0 : 1;
	logger.info(`getShareFile: Accessing file ${id}. Grace share period: ${gracesharePeriod}, max grace share count: ${maxGraceShareCount}`);
	if(!gracesharePeriod){
		share.shareCount++;
		share.lastAccessAt = nowShare;
	}
	if(share.maxAccesses && (share.downloadCount + share.shareCount) >= share.maxAccesses){
		const response = { ...share.toObject() };
		delete response.fileUrl;
		delete response.filePath;
		delete response.password;
		delete response.encryptedKey;
		delete response.encryptionIv;
		delete response.iv;
		await deleteOneFileAndCleanup({ file: share, redis });
		return res.status(404).json({ message: 'File has reached maximum accesses and was removed', file: response });
	}
	const updateShare = await share.save();
	logger.info(`getShareFile: File ${id} accessed. Updated share count to ${updateShare.shareCount}, last maxAccesses to ${updateShare.maxAccesses}`);
	const safe = updateShare.toObject();
	delete safe.fileUrl;
	delete safe.filePath;
	delete safe.password;
	delete safe.encryptedKey;
	delete safe.encryptionIv;
	delete safe.iv;
    res.json({
		success: true,
		message: 'File fetched successfully',
		file: safe
	});
}
export const getRecentUploads = async (req, res) => {
	try {
		const userId = req.user?.id;

		if (!userId) {
			return res.status(400).json({
				success: false,
				message: 'User ID is required'
			});
		}
		const cacheKey = `recent_uploads:${userId}`;

		const cached = await redis.get(cacheKey);
		if (cached) {
			const files = JSON.parse(cached);

			logger.info(`Fetched recent uploads for userId ${userId} - ${files.length} files (from cache)`);

			return res.status(200).json({
				success: true,
				message: "Your Files Loaded Successfully!",
				files,
				source: 'cache'
			});
		}

		logger.info(`Querying recent uploads for userId ${userId} from DB`);

		const files = await File.find({
			userId,
			fileType:{ $ne: 'folder' },
			dropzoneFile: { $ne: true }
		})
		.sort({ createdAt: -1 })
		.limit(5);
		if (files.length > 0) {
			await Promise.all([
				redis.del(cacheKey),
				updateMultipleFiles(userId, files,cacheKey)
			])
		}

		return res.status(200).json({
			success: true,
			message: "Your Files Loaded Successfully!",
			files,
			source: 'db'
		});

	} catch (err) {
		logger.error(`Error fetching recent uploads: ${err.message}`);

		return res.status(500).json({
			success: false,
			message: "Internal Server Error!"
		});
	}
};

export const setShareFiles = async(req,res)=>{
	const {id} = req.params;
	const file = await File.findOne({ fileId: id ,fileType: { $ne: 'folder' }, dropzoneFile: { $ne: true }});
	if(!file){
		return res.status(404).json({ message: 'File not found' });
	}
    if (file.expiresAt && new Date() > new Date(file.expiresAt)) {
		await deleteOneFileAndCleanup({ file, redis });
        return res.status(404).json({ message: 'File has expired and was removed' });
    }
	file.sharedWith++;
	const updatedFile = await file.save();
	if(req.body.userId){
		const user = await User.findById(req.body.userId);
		user.totalFileShares++;
		await user.save();
	}
	res.status(200).json({success:true,message:"File shared successfully",file:updatedFile});
}
