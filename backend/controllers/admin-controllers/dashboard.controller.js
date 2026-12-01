import mongoose from "mongoose";
import File from "../../models/File.model.js";
import User from "../../models/user.model.js";
import Engagement from "../../models/engagement.model.js";
import { sendEmail } from "../../lib/email.controller.js";
import redis from "../../lib/connectRed.js";
import { cacheWithRedis } from "../../lib/connectRed.js";
import { DownloadingLocation } from "../../models/downloading-location.model.js";
import logger from "../../lib/winston.utils.js";
const parseIntQ = (v, d) => {
    const n = parseInt(v, 10);
    return Number.isFinite(n) ? n : d;
};

const calcAvgExpireDaysAgg = async (startDate, endDate) => {
    const [row] = await File.aggregate([
        {
            $match: {
                createdAt: { $gte: startDate, $lt: endDate },
                expiresAt: { $exists: true }
            }
        },
        {
            $project: { diffMs: { $subtract: ['$expiresAt', '$createdAt'] } }
        },
        {
            $group: { _id: null, avgMs: { $avg: '$diffMs' } }
        }
    ]).allowDiskUse(true);
    const avgMs = row?.avgMs || 0;
    return avgMs / (1000 * 60 * 60 * 24);
};

const svcAverageUserIncrease = async (days) => {
    const now = new Date();
    const currentStart = new Date(now); currentStart.setDate(now.getDate() - days);
    const previousStart = new Date(currentStart); previousStart.setDate(previousStart.getDate() - days);

    const [cur, prev] = await Promise.all([
        User.countDocuments({ role: 'user', createdAt: { $gte: currentStart, $lt: now } }),
        User.countDocuments({ role: 'user', createdAt: { $gte: previousStart, $lt: currentStart } }),
    ]);

    const change = cur - prev;
    const changeType = change > 0 ? 'increase' : change < 0 ? 'decrease' : 'no change';
    const percentageChange = prev > 0 ? ((change / prev) * 100).toFixed(2) : cur > 0 ? 100 : 0;

    return { currentPeriodCount: cur, previousPeriodCount: prev, changeType, percentageChange: `${percentageChange}%` };
};

const svcAverageFilesChange = async (days) => {
    const now = new Date();
    const currentStart = new Date(now); 
	currentStart.setDate(now.getDate() - days);
    const previousStart = new Date(currentStart); previousStart.setDate(previousStart.getDate() - days);

    const [cur, prev] = await Promise.all([
        File.countDocuments({ uploadedAt: { $gte: currentStart, $lt: now } }),
        File.countDocuments({ uploadedAt: { $gte: previousStart, $lt: currentStart } }),
    ]);

    const change = cur - prev;
    const changeType = change > 0 ? 'increase' : change < 0 ? 'decrease' : 'no change';
    const percentageChange = prev > 0 ? ((change / prev) * 100).toFixed(2) : cur > 0 ? 100 : 0;
    return { currentPeriodCount: cur, previousPeriodCount: prev, changeType, percentageChange: `${percentageChange}%` };
};

const svcUploadingChart = async (chartType) => {
    const today = new Date();
    const startDate = new Date();
    const endDate = new Date();

    if (chartType === 'today') {
        startDate.setHours(0, 0, 0, 0);
        endDate.setHours(23, 59, 59, 999);
    } else if (chartType === 'yesterday') {
        startDate.setDate(today.getDate() - 1);
        startDate.setHours(0, 0, 0, 0);
        endDate.setDate(today.getDate() - 1);
        endDate.setHours(23, 59, 59, 999);
    } else if (chartType === 'last7days') {
        startDate.setDate(today.getDate() - 6);
        startDate.setHours(0, 0, 0, 0);
        endDate.setHours(23, 59, 59, 999);
    } else if (chartType === 'last30days') {
        startDate.setDate(today.getDate() - 29);
        startDate.setHours(0, 0, 0, 0);
        endDate.setHours(23, 59, 59, 999);
    } else if (chartType === 'last90days') {
        startDate.setDate(today.getDate() - 89);
        startDate.setHours(0, 0, 0, 0);
        endDate.setHours(23, 59, 59, 999);
    } else if (chartType === 'last365days') {
        startDate.setDate(today.getDate() - 364);
        startDate.setHours(0, 0, 0, 0);
        endDate.setHours(23, 59, 59, 999);
    }

    const groupFormat = {
        today: { $hour: '$createdAt' },
        yesterday: { $hour: '$createdAt' },
        last7days: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
        last30days: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
        last90days: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
        last365days: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
    };

    const data = await File.aggregate([
        { $match: { createdAt: { $gte: startDate, $lt: endDate } } },
        { $group: { _id: groupFormat[chartType], count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
    ]).allowDiskUse(true);

    return {
        labels: data.map(d => d._id),
        counts: data.map(d => d.count),
        success: true,
        message: "Chart data fetched successfully"
    };
};

const svcNewUsersPerDay = async (days) => {
    const today = new Date();
    const startDate = new Date();
    startDate.setDate(today.getDate() - days + 1);
    startDate.setHours(0, 0, 0, 0);

    const data = await User.aggregate([
        { $match: { role: 'user', createdAt: { $gte: startDate, $lt: today } } },
        { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } }
    ]).allowDiskUse(true);

    const result = [];
    for (let i = 0; i < days; i++) {
        const d = new Date(startDate);
        d.setDate(startDate.getDate() + i);
        const label = d.toISOString().slice(0, 10);
        const found = data.find(item => item._id === label);
        result.push({ date: label, count: found ? found.count : 0 });
    }
    return result;
};

const svcTotalUploadsPerDay = async (days) => {
    const today = new Date();
    const startDate = new Date();
    startDate.setDate(today.getDate() - days + 1);
    startDate.setHours(0, 0, 0, 0);

    const data = await File.aggregate([
        { $match: { createdAt: { $gte: startDate, $lt: today } } },
        { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } }
    ]).allowDiskUse(true);

    const result = [];
    for (let i = 0; i < days; i++) {
        const d = new Date(startDate);
        d.setDate(startDate.getDate() + i);
        const label = d.toISOString().slice(0, 10);
        const found = data.find(item => item._id === label);
        result.push({ date: label, count: found ? found.count : 0 });
    }
    return result;
};

const svcUserGrowthRate = async (days) => {
    const now = new Date();
    const currentStart = new Date(now); currentStart.setDate(now.getDate() - days);
    const previousStart = new Date(currentStart); previousStart.setDate(previousStart.getDate() - days);

    const [cur, prev] = await Promise.all([
        User.countDocuments({ role: 'user', createdAt: { $gte: currentStart, $lt: now } }),
        User.countDocuments({ role: 'user', createdAt: { $gte: previousStart, $lt: currentStart } }),
    ]);
    const growthRate = prev > 0 ? ((cur - prev) / prev * 100).toFixed(2) : cur > 0 ? 100 : 0;
    return { currentPeriodCount: cur, previousPeriodCount: prev, growthRate: `${growthRate}%` };
};

const svcActiveFileSharers = async (days, limit) => {
    const since = new Date();
    since.setDate(since.getDate() - days);
    const rows = await File.aggregate([
        { $match: { createdAt: { $gte: since } } },
        { $group: { _id: "$uploadedBy", count: { $sum: 1 } } },
        { $match: { _id: { $ne: null } } },
        { $sort: { count: -1 } },
        { $limit: limit }
    ]).allowDiskUse(true);
    return rows.map(r => ({ email: r._id, uploads: r.count }));
};

const svcFolderUploadFrequency = async (days) => {
    const now = new Date();
    const startDate = new Date();
    startDate.setDate(now.getDate() - days + 1);
    startDate.setHours(0, 0, 0, 0);
    const rows = await File.aggregate([
        { $match: { fileType: 'folder', createdAt: { $gte: startDate, $lt: now } } },
        { $group: { _id: '$fileId', count: { $sum: 1 } } },
        { $sort: { count: -1 } }
    ]).allowDiskUse(true);
    return rows.map(r => ({ folderId: r._id, count: r.count }));
};

// Storage stats (sum/avg file size) for current vs previous period
const svcStorageStats = async (days) => {
    const now = new Date();
    const currentStart = new Date(now); currentStart.setDate(now.getDate() - days);
    const previousStart = new Date(currentStart); previousStart.setDate(previousStart.getDate() - days);

    const [curRow] = await File.aggregate([
        { $match: { createdAt: { $gte: currentStart, $lt: now } } },
        { $group: { _id: null, totalBytes: { $sum: '$size' }, avgBytes: { $avg: '$size' } } }
    ]).allowDiskUse(true);
    const [prevRow] = await File.aggregate([
        { $match: { createdAt: { $gte: previousStart, $lt: currentStart } } },
        { $group: { _id: null, totalBytes: { $sum: '$size' }, avgBytes: { $avg: '$size' } } }
    ]).allowDiskUse(true);

    const cTotal = curRow?.totalBytes || 0;
    const pTotal = prevRow?.totalBytes || 0;
    const cAvg = curRow?.avgBytes || 0;
    const pAvg = prevRow?.avgBytes || 0;

    const change = cTotal - pTotal;
    const changeType = change > 0 ? 'increase' : change < 0 ? 'decrease' : 'no change';
    const percentageChange = pTotal > 0 ? ((change / pTotal) * 100).toFixed(2) : cTotal > 0 ? 100 : 0;

    return {
        currentTotalBytes: cTotal,
        previousTotalBytes: pTotal,
        currentAvgBytes: cAvg,
        previousAvgBytes: pAvg,
        changeType,
        percentageChange: `${percentageChange}%`,
    };
};

// Uploads by hour of day (0-23) over the last N days
const svcUploadsByHour = async (days) => {
    const now = new Date();
    const since = new Date(now); since.setDate(now.getDate() - days);
    const rows = await File.aggregate([
        { $match: { createdAt: { $gte: since, $lt: now } } },
        { $group: { _id: { $hour: '$createdAt' }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } }
    ]).allowDiskUse(true);
    const byHour = new Map(rows.map(r => [r._id, r.count]));
    const labels = Array.from({ length: 24 }, (_, h) => h);
    const counts = labels.map(h => byHour.get(h) || 0);
    return { labels, counts };
};

// Engagement summary over the last N days (sessions-based)
const svcEngagementOverall = async (days) => {
    const now = new Date();
    const since = new Date(now); since.setDate(now.getDate() - days + 1); since.setHours(0,0,0,0);
    const [row] = await Engagement.aggregate([
        { $unwind: '$sessions' },
        { $match: { 'sessions.startedAt': { $gte: since, $lt: now } } },
        {
            $project: {
                visitorId: 1,
                duration: { $ifNull: ['$sessions.duration', 0] },
                pagesCount: { $cond: [{ $isArray: '$sessions.pages' }, { $size: '$sessions.pages' }, 0] },
                device: '$sessions.device'
            }
        },
        {
            $group: {
                _id: null,
                uniqueVisitorsSet: { $addToSet: '$visitorId' },
                totalSessions: { $sum: 1 },
                totalDuration: { $sum: '$duration' },
                totalPages: { $sum: '$pagesCount' },
                bounces: { $sum: { $cond: [{ $lte: ['$pagesCount', 1] }, 1, 0] } },
                desktop: { $sum: { $cond: [{ $eq: ['$device', 'desktop'] }, 1, 0] } },
                mobile: { $sum: { $cond: [{ $eq: ['$device', 'mobile'] }, 1, 0] } },
                tablet: { $sum: { $cond: [{ $eq: ['$device', 'tablet'] }, 1, 0] } },
                other: { $sum: { $cond: [{ $eq: ['$device', 'other'] }, 1, 0] } }
            }
        },
        {
            $project: {
                _id: 0,
                uniqueVisitors: { $size: '$uniqueVisitorsSet' },
                totalSessions: 1,
                totalDuration: 1,
                totalPages: 1,
                bounces: 1,
                deviceBreakdown: { desktop: '$desktop', mobile: '$mobile', tablet: '$tablet', other: '$other' }
            }
        }
    ]).allowDiskUse(true);

    const uniqueVisitors = row?.uniqueVisitors || 0;
    const totalSessions = row?.totalSessions || 0;
    const totalDuration = row?.totalDuration || 0;
    const totalPages = row?.totalPages || 0;
    const bounces = row?.bounces || 0;
    const deviceBreakdown = row?.deviceBreakdown || { desktop: 0, mobile: 0, tablet: 0, other: 0 };

    const avgSessionDurationSec = totalSessions > 0 ? Math.round(totalDuration / totalSessions) : 0;
    const avgPagesPerSession = totalSessions > 0 ? Number((totalPages / totalSessions).toFixed(2)) : 0;
    const bounceRatePercent = totalSessions > 0 ? Number(((bounces / totalSessions) * 100).toFixed(2)) : 0;

    return {
        uniqueVisitors,
        totalSessions,
        avgSessionDurationSec,
        avgPagesPerSession,
        bounceRatePercent,
        deviceBreakdown
    };
};

// Blocked files share over the last N days
const svcBlockedFilesStats = async (days) => {
    const now = new Date();
    const since = new Date(now); since.setDate(now.getDate() - days);
    const [total, blocked] = await Promise.all([
        File.countDocuments({ createdAt: { $gte: since, $lt: now } }),
        File.countDocuments({ createdAt: { $gte: since, $lt: now }, blocked: true }),
    ]);
    const blockedRatePercent = total > 0 ? Number(((blocked / total) * 100).toFixed(2)) : 0;
    return { total, blocked, blockedRatePercent };
};

export const getUserById = async (req, res) => {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ message: "Invalid user ID" });
    }
    const user = await User.findById(id).lean();
    if (!user) return res.status(404).json({ message: "User not found" });
    res.status(200).json({ user, success: true, message: "User fetched successfully" });
};

export const getAllFilesDownloadedLocation = async (req, res) => {
	const{
		days = 7,
	} = req.query;
	const now = new Date();
	const since = new Date(now);
	since.setDate(since.getDate() - parseIntQ(days, 7));
	try {
		const data = await DownloadingLocation.find({ createdAt: { $gte: since, $lt: now } })
		.sort({ createdAt: -1 })
		.lean();
		res.status(200).json({ data, success: true, message: "Downloading locations fetched successfully" });
	} catch (e) {
		res.status(500).json({ success: false, message: "Failed to fetch downloading locations", error: e.message });
	}
};

export const updateUserTokens = async (req, res) => {
	// need to send multiple UserIds and tokens to update in one request, so that admin can update tokens for multiple users at once from dashboard
	const{
		userIds,
		token,
	} = req.body;
	if (!Array.isArray(userIds) || userIds.some(id => !mongoose.Types.ObjectId.isValid(id))) {
		return res.status(400).json({ message: "Invalid user IDs" });
	}
	try{
		for (const id of userIds) {
			logger.info(`Clearing cache for user ${id} due to token update`);
			await redis.del(`user:${id}`).catch(() => {});
		}
	}catch(e){
		logger.error("Failed to clear user cache for token update", e);
	}
	const updateUsers = await User.updateMany(
		{ _id: { $in: userIds } },
		{ $set: { tokenBalance: token } }
	);
	res.status(200).json({ message: "User tokens updated successfully", success: true });
};
export const getAllUser = async (req, res) => {
    const {
        page = 1,
        limit = 10,
        sortBy,
        sortOrder = 'desc',
        keyword,
        hasSubscription,
        minTokens,
        isBanned,
    } = req.query;

    const pageInt = parseIntQ(page, 1);
    const limitInt = parseIntQ(limit, 10);

    const filter = {
        role: 'user'
    };
    if (keyword?.trim()) {

        const value = keyword.trim();

        const orFilters = [
            { name: { $regex: value, $options: 'i' } },
            { email: { $regex: value, $options: 'i' } },
        ];

        if (mongoose.Types.ObjectId.isValid(value)) {
            orFilters.push({
                _id: new mongoose.Types.ObjectId(value)
            });
        }

        filter.$or = orFilters;
    }

    if (hasSubscription === 'true') {
        filter.subscription = { $ne: null };
    }

    if (hasSubscription === 'false') {
        filter.$or = [
            { subscription: null },
            { subscription: { $exists: false } }
        ];
    }

    if (minTokens) {
        filter.tokenBalance = {
            $gte: Number(minTokens)
        };
    }

    if (isBanned === 'true') {
        filter.isBanned = true;
    }

    if (isBanned === 'false') {
        filter.isBanned = false;
    }
    let sort = {
        createdAt: -1
    };

    switch (sortBy) {

        case 'new':
            sort = { createdAt: -1 };
            break;

        case 'old':
            sort = { createdAt: 1 };
            break;

        case 'a-z':
            sort = { name: 1 };
            break;

        case 'z-a':
            sort = { name: -1 };
            break;

        case 'recent-login':
            sort = {
                lastLogIn: sortOrder === 'asc' ? 1 : -1
            };
            break;

        case 'highest-tokens':
            sort = {
                tokenBalance: sortOrder === 'asc' ? 1 : -1
            };
            break;

        case 'uploads':
            sort = {
                totalUploads: sortOrder === 'asc' ? 1 : -1
            };
            break;

        default:
            sort = { createdAt: -1 };
    }
    const skip = (pageInt - 1) * limitInt;

    const [total, users] = await Promise.all([

        User.countDocuments(filter),

        User.find(filter)
            .sort(sort)
            .skip(skip)
            .limit(limitInt)
            .select(`
                name
                email
                role
                isBanned
                totalUploads
                totalFileShares
                subscription
                tokenBalance
                tokensPurchased
                lastLogIn
                tokensSpent
                createdAt
            `)
            .lean()
    ]);

    return res.status(200).json({
        users,
        pagination: {
            total,
            page: pageInt,
            limit: limitInt,
            totalPages: Math.ceil(total / limitInt)
        }
    });
};

export const getAverageUserIncrease = async (req, res) => {
    const days = parseIntQ(req.query.days, 7);
    const data = await svcAverageUserIncrease(days);
    res.status(200).json(data);
};

export const getAverageTotalFilesChange = async (req, res) => {
    const days = parseIntQ(req.query.days, 7);
    const data = await svcAverageFilesChange(days);
    res.status(200).json(data);
};

export const getAverageExpireTime = async (req, res) => {
    const days = parseIntQ(req.query.days, 30);
    const now = new Date();
    const currentStart = new Date(now); currentStart.setDate(now.getDate() - days);
    const previousStart = new Date(currentStart); previousStart.setDate(previousStart.getDate() - days);

    const [currentAvg, previousAvg] = await Promise.all([
        calcAvgExpireDaysAgg(currentStart, now),
        calcAvgExpireDaysAgg(previousStart, currentStart),
    ]);

    const change = currentAvg - previousAvg;
    const changeType = change > 0 ? 'increase' : change < 0 ? 'decrease' : 'no change';
    const percentageChange = previousAvg > 0 ? ((change / previousAvg) * 100).toFixed(2) : currentAvg > 0 ? 100 : 0;

    res.status(200).json({
        currentAvg: parseFloat(currentAvg.toFixed(2)),
        previousAvg: parseFloat(previousAvg.toFixed(2)),
        changeType,
        percentageChange: `${percentageChange}%`,
    });
};

export const getUploadingChart = async (req, res) => {
    const chartType = (req.query.chartType || 'last7days');
    const data = await svcUploadingChart(chartType);
    res.status(200).json(data);
};

export const fetchRecentFiles = async (req, res) => {
    const files = await File.find({})
        .sort({ createdAt: -1 })
        .populate('userId', 'email')
        .limit(10)
        .lean();
    res.status(200).json(files);
};

export const removeUserById = async (req, res) => {
    const { id } = req.params;
    const user = await User.findByIdAndDelete(id).lean();
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.status(200).json({ message: 'User removed successfully', userId: user._id });
};

export const banUserById = async (req, res) => {
    const { id } = req.params;
    const user = await User.findById(id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    user.isBanned = !user.isBanned;
    const updatedUser = await user.save();
    res.status(200).json({
        message: user.isBanned ? 'User banned successfully' : 'User unbanned successfully',
        userId: updatedUser._id,
        isBanned: updatedUser.isBanned
    });
};
export const updateUserData = async (req, res) => {
	const { id } = req.params;
	const{
		priceId,
		subscription,
		hasActiveSubscription
	} = req.body;
	logger.info(`Updating user data for user ID ${id}: priceId=${priceId}, subscription=${subscription}, hasActiveSubscription=${hasActiveSubscription}`);
	const user = await User.findById(id);
	if (!user) return res.status(404).json({ message: 'User not found' });
	user.priceId = priceId;
	if(subscription){
		user.subscription = null;
	}else{
		if(mongoose.isValidObjectId(subscription)){
			user.subscription = subscription;
		}
	}
	user.hasActiveSubscription = hasActiveSubscription;
	const updatedUser = await user.save();
	logger.info(`User data updated successfully for user ID ${id}`);
	res.status(200).json({ message: 'User data updated successfully', userId: updatedUser._id });
};
export const updateToken =async (req, res) => {
	const { id } = req.params;
	const{
		newBalance
	} = req.body;
	const user = await User.findById(id);
	if (!user) return res.status(404).json({ message: 'User not found' });
	logger.info(`Updating token balance for user ${user.email} (ID: ${user._id}) to ${newBalance}`);
	user.tokenBalance = newBalance;
	const updatedUser = await user.save();
    await redis.del(`user:${user._id}`).catch(() => {});
	console.log("user: ",user);
	res.status(200).json({ message: 'User token reset successfully', userId: user._id });
}

export const getUserTokensById = async (req, res) => {
    const { id } = req.params;
    const user = await User.findById(id)
        .select('email tokenBalance tokensPurchased tokensSpent hasActiveSubscription role')
        .lean();
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    return res.status(200).json({
        success: true,
        message: 'User token summary fetched successfully',
        data: {
            userId: id,
            email: user.email,
            role: user.role,
            hasActiveSubscription: Boolean(user.hasActiveSubscription),
            tokenBalance: Number(user.tokenBalance || 0),
            tokensPurchased: Number(user.tokensPurchased || 0),
            tokensSpent: Number(user.tokensSpent || 0),
        },
    });
}
export const trySendingEmail = async (req, res) => {
    const { to, type, subject, body } = req.body;
    let html = '';
    if (type === 'promotion') {
        html = `<div style="font-family:sans-serif;padding:24px;background:#f8fafc;color:#222">
            <h2 style="color:#2563eb">${subject}</h2>
            <div style="margin-top:16px;font-size:16px;">${body}</div>
            <div style="margin-top:32px;font-size:13px;color:#888;">Enjoy exclusive offers and updates from File Storage App!</div>
        </div>`;
    } else if (type === 'notification') {
        html = `<div style="font-family:sans-serif;padding:24px;background:#f3f4f6;color:#222">
            <h2 style="color:#059669">${subject}</h2>
            <div style="margin-top:16px;font-size:16px;">${body}</div>
            <div style="margin-top:32px;font-size:13px;color:#888;">This is a notification from File Storage App.</div>
        </div>`;
    } else if (type === 'alert') {
        html = `<div style="font-family:sans-serif;padding:24px;background:#fef2f2;color:#b91c1c">
            <h2 style="color:#b91c1c">${subject}</h2>
            <div style="margin-top:16px;font-size:16px;">${body}</div>
            <div style="margin-top:32px;font-size:13px;color:#b91c1c;">Please review this alert from File Storage App.</div>
        </div>`;
    } else {
        html = `<div style="font-family:sans-serif;padding:24px;background:#fff;color:#222">
            <h2>${subject}</h2>
            <div style="margin-top:16px;font-size:16px;">${body}</div>
        </div>`;
    }
    await sendEmail(to, subject, '', html);
    res.status(200).json({ message: 'Email sent successfully' });
};

export const getNewUsersPerDay = async (req, res) => {
    const days = parseIntQ(req.query.days, 7);
    const result = await svcNewUsersPerDay(days);
    res.status(200).json({ success: true, message: "New users per day fetched successfully", data: result });
};

export const getTotalUploadsPerDay = async (req, res) => {
    const days = parseIntQ(req.query.days, 7);
    const data = await svcTotalUploadsPerDay(days);
    res.status(200).json({ success: true, message: "Total uploads per day fetched successfully", data });
};

export const getUserGrowthRate = async (req, res) => {
    const days = parseIntQ(req.query.days, 7);
    const cacheKey = `dashboard:userGrowthRate:${days}`;
    try {
        const data = await cacheWithRedis(cacheKey, () => svcUserGrowthRate(days), 60);
        res.status(200).json({ success: true, message: "User growth rate fetched successfully", data });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
};
export const getBlockedFilesStats = async (req, res) => {
    const days = parseIntQ(req.query.days, 7);
    const cacheKey = `dashboard:blockedFilesStats:${days}`;
    try {
        const data = await cacheWithRedis(cacheKey, () => svcBlockedFilesStats(days), 60);
        res.status(200).json({ success: true, message: "Blocked files stats fetched successfully", data });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
};

export const getVisitorEngament = async (req, res) => {
    const days = parseIntQ(req.query.days, 7);
    const now = new Date();
    const startDate = new Date();
    startDate.setDate(now.getDate() - days + 2);
    startDate.setHours(0, 0, 0, 0);
    
    const data = await cacheWithRedis(`dashboard:visitorEngagement:${days}`, async () => {
		// Your original aggregation logic here
		const now = new Date();
		const startDate = new Date();
		startDate.setDate(now.getDate() - days + 2);
		startDate.setHours(0, 0, 0, 0);

		const agg = await Engagement.aggregate([
			{
				$match: {
					$or: [
						{ "sessions.startedAt": { $gte: startDate, $lt: now } },
						{ firstVisit: { $gte: startDate, $lt: now } }
					]
				}
			},
			{ $unwind: "$sessions" },
			{ $match: { "sessions.startedAt": { $gte: startDate, $lt: now } } },
			{
				$project: {
					visitorId: 1,
					day: { $dateToString: { format: "%Y-%m-%d", date: "$sessions.startedAt" } },
					firstVisitDay: { $dateToString: { format: "%Y-%m-%d", date: "$firstVisit" } },
					duration: { $ifNull: ["$sessions.duration", 0] },
					pagesCount: { $cond: [{ $isArray: "$sessions.pages" }, { $size: "$sessions.pages" }, 0] },
					device: "$sessions.device"
				}
			},
			{
				$group: {
					_id: "$day",
					visitors: { $addToSet: { visitorId: "$visitorId", firstVisitDay: "$firstVisitDay" } },
					totalSessions: { $sum: 1 },
					totalDuration: { $sum: "$duration" },
					totalPages: { $sum: "$pagesCount" },
					desktop: { $sum: { $cond: [{ $eq: ["$device", "desktop"] }, 1, 0] } },
					mobile: { $sum: { $cond: [{ $eq: ["$device", "mobile"] }, 1, 0] } },
					tablet: { $sum: { $cond: [{ $eq: ["$device", "tablet"] }, 1, 0] } },
					other: { $sum: { $cond: [{ $eq: ["$device", "other"] }, 1, 0] } }
				}
			},
			{
				$project: {
					_id: 0,
					day: "$_id",
					uniqueVisitors: { $size: "$visitors" },
					firstTime: {
						$size: {
							$filter: {
								input: "$visitors",
								as: "v",
								cond: { $eq: ["$$v.firstVisitDay", "$_id"] }
							}
						}
					},
					repeat: {
						$subtract: [
							{ $size: "$visitors" },
							{
								$size: {
									$filter: {
										input: "$visitors",
										as: "v",
										cond: { $eq: ["$$v.firstVisitDay", "$_id"] }
									}
								}
							}
						]
					},
					totalSessions: 1,
					totalDuration: 1,
					totalPages: 1,
					deviceBreakdown: {
						desktop: "$desktop",
						mobile: "$mobile",
						tablet: "$tablet",
						other: "$other"
					}
				}
			},
			{ $sort: { day: 1 } }
		]).allowDiskUse(true);

		const byDay = new Map(agg.map(d => [d.day, d]));
		const result = [];
		for (let i = 0; i < days; i++) {
			const d = new Date(startDate);
			d.setDate(startDate.getDate() + i);
			const label = d.toISOString().slice(0, 10);
			const row = byDay.get(label);
			if (row) {
				result.push({
					date: label,
					uniqueVisitors: row.uniqueVisitors,
					firstTime: row.firstTime,
					repeat: row.repeat,
					sessions: row.totalSessions,
					totalDurationSec: row.totalDuration,
					avgSessionDurationSec: row.totalSessions > 0 ? Math.round(row.totalDuration / row.totalSessions) : 0,
					totalPages: row.totalPages,
					devices: row.deviceBreakdown
				});
			} else {
				result.push({
					date: label,
					uniqueVisitors: 0,
					firstTime: 0,
					repeat: 0,
					sessions: 0,
					totalDurationSec: 0,
					avgSessionDurationSec: 0,
					totalPages: 0,
					devices: { desktop: 0, mobile: 0, tablet: 0, other: 0 }
				});
			}
		}
		return result;
	}, 60); // cache for 60 seconds

	res.status(200).json({ success: true, message: "Visitor engagement data fetched successfully", data });
};

export const getMostActiveFileSharers = async (req, res) => {
    const days = parseIntQ(req.query.days, 7);
    const limit = parseIntQ(req.query.limit, 10);
    const data = await svcActiveFileSharers(days, limit);
    res.status(200).json({ success: true, message: "Most active file sharers fetched successfully", data });
};

export const getFolderUploadFrequency = async (req, res) => {
    const days = parseIntQ(req.query.days, 7);
    const data = await svcFolderUploadFrequency(days);
    res.status(200).json({
        success: true,
        message: `Folder upload frequency for last ${days} days fetched successfully`,
        data
    });
};

async function computeDashboardSummary(days) {
    const chartType = `last${days}days`;
    const sharersLimit = 5;

    const now = new Date();
    const currentStart = new Date(now); currentStart.setDate(now.getDate() - days);
    const previousStart = new Date(currentStart); previousStart.setDate(previousStart.getDate() - days);

    // Run all dashboard queries in parallel
    const [
        averageUser,
        averageFiles,
        dashboardChart,
        newUsersPerDay,
        totalUploadsPerDay,
        userGrowthRate,
        activeFileSharers,
        folderUploadFrequency,
        currentAvgExpire,
        previousAvgExpire,
        storageStats,
        uploadsByHour,
        engagementSummary,
        blockedFiles
    ] = await Promise.all([
        svcAverageUserIncrease(days),
        svcAverageFilesChange(days),
        svcUploadingChart(chartType),
        svcNewUsersPerDay(days),
        svcTotalUploadsPerDay(days),
        svcUserGrowthRate(days),
        svcActiveFileSharers(days, sharersLimit),
        svcFolderUploadFrequency(days),
        calcAvgExpireDaysAgg(currentStart, now),
        calcAvgExpireDaysAgg(previousStart, currentStart),
        svcStorageStats(days),
        svcUploadsByHour(days),
        svcEngagementOverall(days),
        svcBlockedFilesStats(days),
    ]);

    const change = currentAvgExpire - previousAvgExpire;
    const changeType = change > 0 ? 'increase' : change < 0 ? 'decrease' : 'no change';
    const percentageChange = previousAvgExpire > 0 ? ((change / previousAvgExpire) * 100).toFixed(2) : currentAvgExpire > 0 ? 100 : 0;

    const averageExpiresTime = {
        currentAvg: parseFloat((currentAvgExpire).toFixed(2)),
        previousAvg: parseFloat((previousAvgExpire).toFixed(2)),
        changeType,
        percentageChange: `${percentageChange}%`,
    };

    // Compose the summary object
    return {
        averageUser,
        averageFiles,
        dashboardChart,
        newUsersPerDay,
        totalUploadsPerDay,
        userGrowthRate,
        activeFileSharers,
        folderUploadFrequency,
        averageExpiresTime,
        storageStats,
        uploadsByHour,
        engagementSummary,
        blockedFiles
    };
}
export const getDashboardSummary = async (req, res) => {
	const requestedDays = parseIntQ(req.query.days, 7);
	const days = [7, 30, 90].includes(requestedDays) ? requestedDays : 7;
	const cacheKey = `dashboard:summary:${days}`;
	// Try to get cached data
	const cached = await redis.get(cacheKey);
	if (cached) {
		return res.status(200).json(JSON.parse(cached));
	}
    const summary = await computeDashboardSummary(days);

	// Cache the result for 60 seconds
	await redis.set(cacheKey, JSON.stringify(summary), 'EX', 60);

	return res.status(200).json(summary);
};