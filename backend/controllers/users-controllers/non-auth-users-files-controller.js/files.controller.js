import redis from "../../../lib/connectRed.js";
import { updateMultipleFiles } from "../../../lib/Merge-Helpers/mergeChunksController.js";
import logger from "../../../lib/winston.utils.js";
import File from "../../../models/File.model.js";

export const getRecentUploadsByUniqueId = async (req, res) => {
	const { uniqueId } = req.query;

	if (!uniqueId) {
		return res.status(400).json({
			success: false,
			message: 'Unique ID is required'
		});
	}


	try {
		const cacheKey = `recent_uploads:${uniqueId}`;
		const cached = await redis.get(cacheKey);

		if (cached) {
			return res.status(200).json({
				success: true,
				files: JSON.parse(cached),
				source: 'cache'
			});
		}

		const files = await File.find({
			uniqueId,
			fileType: { $ne: 'folder' },
			dropzoneFile: { $ne: true }
		})
		.sort({ createdAt: -1 })
		.limit(5);

		if (files.length > 0) {
			logger.info("Fetched recent uploads for uniqueId", uniqueId, "from DB - files:", files);
			await updateMultipleFiles(uniqueId, files,cacheKey);
		}

		return res.status(200).json({
			success: true,
			files,
			source: 'db'
		});

	} catch (err) {
		logger.error(`Error fetching recent uploads for uniqueId ${uniqueId}:`,err);
		return res.status(500).json({
			success: false,
			message: 'Unique ID Internal Server Error'
		});
	}
};

