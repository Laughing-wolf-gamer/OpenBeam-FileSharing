import mongoose from 'mongoose';
import UploadAttempt from '../../models/uploadAttempt.model.js';
import logger from '../../lib/winston.utils.js';
import redis from '../../lib/connectRed.js';

const toInt = (v, d = 0) => {
	const n = Number(v);
	return Number.isFinite(n) ? n : d;
};

export const getUploadAttempts = async (req, res) => {
	const page = Math.max(1, toInt(req.query.page, 1));
	const limit = Math.min(100, Math.max(1, toInt(req.query.limit, 10)));
	const { status, userId, email, q, from, to } = req.query || {};

	const filter = {};
	if (status) filter.status = status;
	if (userId && mongoose.isValidObjectId(userId)) filter.userId = userId;
	if (email) {
		filter.$or = [
			{ guestEmail: { $regex: String(email), $options: 'i' } },
			{ recipientEmails: { $elemMatch: { $regex: String(email), $options: 'i' } } },
		];
	}
	if (q) {
		filter.$or = [
			...(filter.$or || []),
			{ 'files.name': { $regex: String(q), $options: 'i' } },
			{ note: { $regex: String(q), $options: 'i' } },
		];
	}
	if (from || to) {
		filter.createdAt = {};
		if (from) filter.createdAt.$gte = new Date(from);
		if (to) filter.createdAt.$lte = new Date(to);
	}

	const skip = (page - 1) * limit;

	const [items, total] = await Promise.all([
		UploadAttempt.find(filter)
			.sort({ createdAt: -1 })
			.skip(skip)
			.limit(limit)
			.populate('userId', 'email name')
			.lean(),
		UploadAttempt.countDocuments(filter),
	]);

	const mapped = items.map((it) => {
		const durationSec =
			it?.startedAt && it?.endedAt ? Math.max(0, Math.round((new Date(it.endedAt) - new Date(it.startedAt)) / 1000)) : 0;
		return {
			...it,
			durationSec,
		};
	});

	return res.status(200).json({
		success: true,
		page,
		limit,
		total,
		pages: Math.ceil(total / limit),
		items: mapped,
	});
};

export const getUploadAttemptById = async (req, res) => {
	const { id } = req.params;
	const doc = await UploadAttempt.findById(id).lean();
	if (!doc) return res.status(404).json({ success: false, message: 'Not found' });
	const durationSec =
	doc?.startedAt && doc?.endedAt ? Math.max(0, Math.round((new Date(doc.endedAt) - new Date(doc.startedAt)) / 1000)) : 0;
	return res.status(200).json({ success: true, item: { ...doc, durationSec } });
};
export const deleteAttemsptsBulk = async(req,res)=>{
	const {ids} = req.body;
	console.log(`Received request to delete upload attempts with ids: `,req.body);
	if(!Array.isArray(ids) || ids.some(id => !mongoose.isValidObjectId(id))){
		logger.warn('Invalid ids array provided for deleteAttemsptsBulk:', ids);
		return res.status(400).json({success:false,message:"Invalid ids array"});
	}
	try{
		const result = await UploadAttempt.deleteMany({_id: {$in: ids}});
		const redisKeys = ids.map(id => `attempt:${id}`);
		const uploadingKeys = ids.map(id => `uploading:${id}`);
		try {
			if (redisKeys.length > 0) await redis.del(...redisKeys);
			if (uploadingKeys.length > 0) await redis.del(...uploadingKeys);
		} catch (err) {
			logger.error('Redis cache error (deleteAttemsptsBulk):', err);
		}
		return res.status(200).json({success:true,deletedCount: result.deletedCount});
	}catch(err){
		logger.error('Error in deleteAttemsptsBulk:', err);
		return res.status(500).json({success:false,message:"Internal server error"});
	}
}