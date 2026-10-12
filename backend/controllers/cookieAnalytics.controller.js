import crypto from 'crypto';
import CookieConsent from '../models/cookieConsent.model.js';
import LegalSettings from '../models/legal.modal.js';
import CookieAnalyticsEvent from '../models/cookieAnalytics.model.js';
import ToolCreditUsage from '../models/toolCreditUsage.model.js';
import User from '../models/user.model.js';

function hashIp(ip){
  if(!ip) return undefined;
  return crypto.createHash('sha256').update(ip).digest('hex');
}

function resolveVisitorId(req){
  if(req.sessionID) return req.sessionID;
  const raw = (req.headers['user-agent']||'') + '|' + (req.ip || '');
  return crypto.createHash('md5').update(raw).digest('hex');
}

export const recordEvent = async (req,res) => {
	const { event, path='/', meta } = req.body || {};
	if(!event) return res.status(400).json({ success:false, message:'event required'});
	const visitorId = resolveVisitorId(req);
	const userId = req.user?._id;
	const ipHash = hashIp(req.ip);
	const userAgent = req.headers['user-agent'];
	const legal = await LegalSettings.findOne({}).select('cookiePolicy.version').lean();
	const version = legal?.cookiePolicy?.version || '';
	// fetch consent to attach accepted categories
	let consent;
	if(userId){
		consent = await CookieConsent.findOne({ userId, version });
	}
	if(!consent){
		consent = await CookieConsent.findOne({ visitorId, version });
	}
	const preferencesObj = consent?.preferences ? Object.fromEntries(consent.preferences) : {};
	const consentCategoriesAccepted = Object.entries(preferencesObj).filter(([,v])=>v).map(([k])=>k);
	const doc = await CookieAnalyticsEvent.create({
		event,
		path,
		meta,
		sessionId: req.sessionID,
		visitorId,
		userId,
		ipHash,
		userAgent,
		consentCategoriesAccepted,
		consentVersion: version,
		referrer: req.get('referer') || req.get('referrer') || ''
	});
	res.json({ success:true, id: doc._id });
};

export const summary = async (req,res) => {
	const { from, to, path } = req.query;
	const match = {};
	if(from || to){
		match.ts = {};
		if(from) match.ts.$gte = new Date(from);
		if(to) match.ts.$lte = new Date(to);
	}
	if(path) match.path = path;
		const pipeline = [ { $match: match }, {
		$group: {
			_id: null,
			totalEvents: { $sum: 1 },
			pageviews: { $sum: { $cond: [{ $eq:['$event','pageview']},1,0]}},
			clicks: { $sum: { $cond: [{ $eq:['$event','click']},1,0]}},
			uniqueVisitors: { $addToSet: '$visitorId' },
		}
	}, { $project: { _id:0, totalEvents:1, pageviews:1, clicks:1, uniqueVisitors: { $size: '$uniqueVisitors' } } } ];
	const result = await CookieAnalyticsEvent.aggregate(pipeline);
	return res.json({ success:true, summary: result[0] || { totalEvents:0, pageviews:0, clicks:0, uniqueVisitors:0 } });
};
export const listEvents = async (req,res) => {
    const { event, limit=50, skip=0 } = req.query;
    const q = {};
    if(event) q.event = event;
    const docs = await CookieAnalyticsEvent.find(q).sort({ ts:-1 }).skip(Number(skip)).limit(Number(limit));
    res.json({ success:true, events: docs });
};

export const deleteEventsBulk = async (req,res) => {
	const { ids } = req.body;
	if(!ids || !Array.isArray(ids) || ids.length === 0) return res.status(400).json({ success:false, message:'ids required' });
	const result = await CookieAnalyticsEvent.deleteMany({ _id: { $in: ids } });
	res.json({ success:true, deletedCount: result.deletedCount });
};

export const freeCreditToolUsage = async (req, res) => {
	const { from, to } = req.query;
	const match = { freeTokensUsed: { $gt: 0 } };
	if (from || to) {
		match.createdAt = {};
		if (from) {
			match.createdAt.$gte = new Date(from);
			if (Number.isNaN(match.createdAt.$gte.getTime())) {
				return res.status(400).json({ success: false, message: 'Invalid from date' });
			}
		}
		if (to) {
			match.createdAt.$lte = new Date(to);
			if (Number.isNaN(match.createdAt.$lte.getTime())) {
				return res.status(400).json({ success: false, message: 'Invalid to date' });
			}
		}
	}

	const usageByUser = await ToolCreditUsage.aggregate([
		{ $match: match },
		{
			$group: {
				_id: '$userId',
				totalUses: { $sum: 1 },
				freeTokensUsed: { $sum: '$freeTokensUsed' },
				tools: { $push: '$tools' },
				lastUsedAt: { $max: '$createdAt' },
			},
		},
		{ $sort: { freeTokensUsed: -1, lastUsedAt: -1 } },
	]);

	const userIds = usageByUser.map(({ _id }) => _id);
	const usersById = new Map(
		(await User.find({ _id: { $in: userIds } }).select('name email').lean())
			.map((user) => [String(user._id), user])
	);
	const users = usageByUser.map((usage) => {
		const user = usersById.get(String(usage._id));
		return {
			userId: usage._id,
			name: user?.name || null,
			email: user?.email || null,
			totalUses: usage.totalUses,
			freeTokensUsed: usage.freeTokensUsed,
			tools: [...new Set(usage.tools.flat())],
			lastUsedAt: usage.lastUsedAt,
		};
	});

	res.json({
		success: true,
		summary: {
			uniqueUsers: users.length,
			totalUses: users.reduce((total, user) => total + user.totalUses, 0),
			freeTokensUsed: users.reduce((total, user) => total + user.freeTokensUsed, 0),
		},
		users,
	});
};
