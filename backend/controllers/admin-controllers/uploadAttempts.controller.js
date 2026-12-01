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
			{ 'files.clientId': { $regex: String(q), $options: 'i' } },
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
			.select('status startedAt endedAt progress totalFiles totalBytes userId guestEmail')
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

export const getUploadAttemptReport = async (req, res) => {
	const requestedDays = toInt(req.query.days, 7);
	const days = [7, 30, 90].includes(requestedDays) ? requestedDays : 7;
	const now = new Date();
	const since = new Date(now);
	since.setUTCDate(now.getUTCDate() - days + 1);
	since.setUTCHours(0, 0, 0, 0);
	const periodFilter = { startedAt: { $gte: since, $lte: now } };
	const attentionFilter = { ...periodFilter, status: { $in: ['failed', 'started'] } };

	const [summaryRows, dailyRows, failed, incomplete] = await Promise.all([
		UploadAttempt.aggregate([
			{ $match: attentionFilter },
			{
				$group: {
					_id: '$status',
					attempts: { $sum: 1 },
					files: { $sum: '$totalFiles' },
					bytes: { $sum: '$totalBytes' },
				},
			},
		]).allowDiskUse(true),
		UploadAttempt.aggregate([
			{ $match: attentionFilter },
			{
				$group: {
					_id: {
						date: { $dateToString: { format: '%Y-%m-%d', date: '$startedAt' } },
						status: '$status',
					},
					attempts: { $sum: 1 },
				},
			},
			{ $sort: { '_id.date': 1 } },
		]).allowDiskUse(true),
		UploadAttempt.find({ ...periodFilter, status: 'failed' })
			.sort({ startedAt: -1 })
			.limit(5)
			.select('status startedAt endedAt errorMessage totalFiles totalBytes userId guestEmail')
			.populate('userId', 'email name')
			.lean(),
		UploadAttempt.find({ ...periodFilter, status: 'started' })
			.sort({ startedAt: -1 })
			.limit(5)
			.select('status startedAt endedAt progress totalFiles totalBytes userId guestEmail')
			.populate('userId', 'email name')
			.lean(),
	]);

	const emptyTotals = { attempts: 0, files: 0, bytes: 0 };
	const totals = {
		failed: { ...emptyTotals },
		incomplete: { ...emptyTotals },
	};
	for (const row of summaryRows) {
		const key = row._id === 'failed' ? 'failed' : 'incomplete';
		totals[key] = { attempts: row.attempts, files: row.files, bytes: row.bytes };
	}

	const dailyByDate = new Map();
	for (const row of dailyRows) {
		const date = row._id.date;
		if (!dailyByDate.has(date)) {
			dailyByDate.set(date, { date, failed: 0, incomplete: 0 });
		}
		dailyByDate.get(date)[row._id.status === 'failed' ? 'failed' : 'incomplete'] = row.attempts;
	}
	const daily = Array.from({ length: days }, (_, index) => {
		const date = new Date(since);
		date.setUTCDate(since.getUTCDate() + index);
		const label = date.toISOString().slice(0, 10);
		return dailyByDate.get(label) || { date: label, failed: 0, incomplete: 0 };
	});

	const addDuration = items => items.map(item => ({
		...item,
		durationSec: item.startedAt
			? Math.max(0, Math.round(((item.endedAt ? new Date(item.endedAt) : now) - new Date(item.startedAt)) / 1000))
			: 0,
	}));

	return res.status(200).json({
		success: true,
		days,
		totals,
		daily,
		recent: {
			failed: addDuration(failed),
			incomplete: addDuration(incomplete),
		},
	});
};

export const getUploadAttemptById = async (req, res) => {
	const { id } = req.params;
	const doc = await UploadAttempt.findById(id)
		.select('status progress startedAt endedAt userId guestEmail recipientEmails ipAddress userAgent zipMerged note files.size files.type files.clientId errorMessage shareIds totalFiles totalBytes')
		.lean();
	if (!doc) return res.status(404).json({ success: false, message: 'Not found' });
	const durationSec =
	doc?.startedAt && doc?.endedAt ? Math.max(0, Math.round((new Date(doc.endedAt) - new Date(doc.startedAt)) / 1000)) : 0;
	return res.status(200).json({ success: true, item: { ...doc, durationSec } });
};
export const deleteAttemsptsBulk = async(req,res)=>{
	const {ids} = req.body;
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