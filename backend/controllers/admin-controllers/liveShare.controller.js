import LiveShare from "../../models/liveShare.model.js";

export const getAllLiveShares = async (req, res) => {
	const { page = 1, limit = 10, keyWord = "", sortBy = "new" } = req.query;
	const pageInt = parseInt(page) || 1;
	const limitInt = parseInt(limit) || 10;
	const skip = (pageInt - 1) * limitInt;

	const filter = {};
	if (keyWord && keyWord.trim()) {
		const kw = keyWord.trim();
		filter.$or = [
			{ name: { $regex: kw, $options: 'i' } },
			{ roomId: { $regex: kw, $options: 'i' } }
		];
	}

	const sort = {};
	switch (sortBy) {
		case 'old':
		sort.createdAt = 1; break;
		case 'name':
		sort.name = 1; break;
		case 'files':
		sort.totalFilesShared = -1; break;
		case 'new':
		default:
		sort.createdAt = -1; break;
	}

	const [liveShares, total] = await Promise.all([
		LiveShare.find(filter)
			.populate('createdBy', 'email name')
			.populate('joinedUsers', 'email')
			.sort(sort)
			.skip(skip)
			.limit(limitInt),
		LiveShare.countDocuments(filter)
	]);

	res.status(200).json({
		liveShares,
		pagination: {
			total,
			page: pageInt,
			limit: limitInt,
			totalPages: Math.ceil(total / limitInt)
		}
	});
};

export const deleteBulkLiveShares = async (req, res) => {
	const { ids } = req.body;
	if (!ids || !Array.isArray(ids) || ids.length === 0) {
		return res.status(400).json({ success: false, message: 'ids required' });
	}
	const result = await LiveShare.deleteMany({ _id: { $in: ids } });
	res.json({ success: true, deletedCount: result.deletedCount });
};
