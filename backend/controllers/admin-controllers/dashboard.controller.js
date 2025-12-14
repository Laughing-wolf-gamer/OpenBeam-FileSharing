import mongoose from "mongoose";
import File from "../../models/File.model.js";
import User from "../../models/user.model.js";
import Engagement from "../../models/engagement.model.js";
import { sendEmail } from "../../lib/email.controller.js";

// Helpers
const parseIntQ = (v, d) => {
    const n = parseInt(v, 10);
    return Number.isFinite(n) ? n : d;
};

// Compute avg expire time via aggregation (faster than loading docs)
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

// Internal service fns (reused by summary)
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

// Exports (optimized and with small fixes)
export const getUserById = async (req, res) => {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ message: "Invalid user ID" });
    }
    const user = await User.findById(id).lean();
    if (!user) return res.status(404).json({ message: "User not found" });
    res.status(200).json({ user, success: true, message: "User fetched successfully" });
};

export const getAllUser = async (req, res) => {
    const { page = 1, limit = 10, sortBy } = req.query;
    const pageInt = parseIntQ(page, 1);
    const limitInt = parseIntQ(limit, 10);

    const filter = { role: 'user' };
    const sort = { createdAt: -1 };
    if (sortBy) {
        switch (sortBy) {
            case "new": sort.createdAt = -1; break;
            case "old": sort.createdAt = 1; break;
            case "a-z": sort.name = 1; break;
            case "z-a": sort.name = -1; break;
            default: sort.createdAt = -1;
        }
    }

    if (req.query.keyword?.trim()) {
        const keyword = req.query.keyword.trim();
        const orFilters = [
            { name: { $regex: keyword, $options: 'i' } },
            { email: { $regex: keyword, $options: 'i' } },
        ];
        if (mongoose.Types.ObjectId.isValid(keyword)) {
            orFilters.push({ _id: new mongoose.Types.ObjectId(keyword) });
        }
        filter.$or = orFilters;
    }

    const skip = (pageInt - 1) * limitInt; // FIX: use limitInt
    const [total, users] = await Promise.all([
        User.countDocuments(filter),
        User.find(filter)
            .sort(sort)
            .skip(skip)
            .limit(limitInt)
            .select('name email role isBanned createdAt') // projection
            .lean()
    ]);

    res.status(200).json({
        users,
        pagination: { total, page: pageInt, limit: limitInt, totalPages: Math.ceil(total / limitInt) },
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
    const data = await svcUserGrowthRate(days);
    res.status(200).json({ success: true, message: "User growth rate fetched successfully", data });
};

export const getVisitorEngament = async (req, res) => {
    const days = parseIntQ(req.query.days, 7);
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
    res.status(200).json({ success: true, message: "Visitor engagement data fetched successfully", data: result });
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

// NEW: Single summary endpoint to reduce round-trips
export const getDashboardSummary = async (req, res) => {
    const days = parseIntQ(req.query.days, 7);
    const chartType = (req.query.chartType || 'last7days');
    const sharersLimit = parseIntQ(req.query.sharersLimit, 10);
    const avgExpireDays = parseIntQ(req.query.avgExpireDays, 30);

    const now = new Date();
    const currentStart = new Date(now); currentStart.setDate(now.getDate() - avgExpireDays);
    const previousStart = new Date(currentStart); previousStart.setDate(previousStart.getDate() - avgExpireDays);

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
        previousAvgExpire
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

    res.status(200).json({
        success: true,
        message: 'Dashboard summary loaded',
        averageUser,
        averageFiles,
        averageExpiresTime,
        dashboardChart,
        newUsersPerDay,
        totalUploadsPerDay,
        userGrowthRate,
        activeFileSharers,
        folderUploadFrequency
    });
};