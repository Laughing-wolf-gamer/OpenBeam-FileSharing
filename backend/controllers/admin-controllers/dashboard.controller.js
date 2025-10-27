import mongoose from "mongoose";
import File from "../../models/File.model.js";
import User from "../../models/user.model.js";
import Engagement from "../../models/engagement.model.js";
import { sendEmail } from "../../lib/email.controller.js";
import logger from "../../lib/winston.utils.js";




export const getUserById = async (req, res) => {
	const { id } = req.params;

	if (!mongoose.Types.ObjectId.isValid(id)) {
		return res.status(400).json({ message: "Invalid user ID" });
	}

	const user = await User.findById(id);
	if (!user) {
		return res.status(404).json({ message: "User not found" });
	}
	res.status(200).json({
		user,
		success:true,
		message: "User fetched successfully",
	});
}

export const getAllUser = async(req,res)=>{
	const{page = 1,limit = 10,sortBy} = req.query
	const pageInt = parseInt(page) || 1;     // default to page 1
    const limitInt = parseInt(limit) || 5;  // default to 10 items per page
	const filter = {role:'user'}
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
				sort.name = 1
				break;
			case "z-a":
				sort.name = -1
				break;
			default:
				sort.createdAt = -1
		}
	}

	if (req.query.keyword?.trim()) {
		const keyword = req.query.keyword.trim();
		const orFilters = [
			{ name: { $regex: keyword, $options: 'i' } },
			{ email: { $regex: keyword, $options: 'i' } },
		];

		// Try matching exact ObjectId if keyword is a valid one
		if (mongoose.Types.ObjectId.isValid(keyword)) {
			orFilters.push({ _id: new mongoose.Types.ObjectId(keyword) });
		}

		filter.$or = orFilters;
	}
    const skip = (pageInt - 1) * limit;
	const [total,users] = await Promise.all([
		User.countDocuments(filter),
		User.find(filter).sort(sort).skip(skip).limit(limitInt)
	]);
    res.status(200).json({
		users,
		pagination: {
			total,
			page:pageInt,
			limit:limitInt,
			totalPages: Math.ceil(total / limitInt),
		},
    });
}


export const getAverageUserIncrease = async (req, res) => {
	const now = new Date();

    const days = parseInt(req.query.days) || 7;

    const currentPeriodStart = new Date(now);
    currentPeriodStart.setDate(now.getDate() - days);

    const previousPeriodStart = new Date(currentPeriodStart);
    previousPeriodStart.setDate(previousPeriodStart.getDate() - days);

    // Get user count for current period
    const currentPeriodCount = await User.countDocuments({
		role: 'user',
      	createdAt: { $gte: currentPeriodStart, $lt: now },
    });

    // Get user count for previous period
    const previousPeriodCount = await User.countDocuments({
		role: 'user',
      	createdAt: { $gte: previousPeriodStart, $lt: currentPeriodStart },
    });

    // Determine trend
    const change = currentPeriodCount - previousPeriodCount;
    const changeType = change > 0 ? 'increase' : change < 0 ? 'decrease' : 'no change';
    const percentageChange =
      previousPeriodCount > 0
        ? ((change / previousPeriodCount) * 100).toFixed(2)
        : currentPeriodCount > 0
        ? 100
        : 0;

    res.status(200).json({
		currentPeriodCount,
		previousPeriodCount,
		changeType,
		percentageChange: `${percentageChange}%`,
    });
};

export const getAverageTotalFilesChange = async(req,res)=>{
	const now = new Date();

    const days = parseInt(req.query.days) || 7;

    const currentPeriodStart = new Date(now);
    currentPeriodStart.setDate(now.getDate() - days);

    const previousPeriodStart = new Date(currentPeriodStart);
    previousPeriodStart.setDate(previousPeriodStart.getDate() - days);

    // Get user count for current period
    const currentPeriodCount = await File.countDocuments({
      	createdAt: { $gte: currentPeriodStart, $lt: now },
    });

    // Get user count for previous period
    const previousPeriodCount = await File.countDocuments({
      	createdAt: { $gte: previousPeriodStart, $lt: currentPeriodStart },
    });

    // Determine trend
    const change = currentPeriodCount - previousPeriodCount;
    const changeType = change > 0 ? 'increase' : change < 0 ? 'decrease' : 'no change';
    const percentageChange =
      previousPeriodCount > 0
        ? ((change / previousPeriodCount) * 100).toFixed(2)
        : currentPeriodCount > 0
        ? 100
        : 0;

    res.status(200).json({
		currentPeriodCount,
		previousPeriodCount,
		changeType,
		percentageChange: `${percentageChange}%`,
    });
}

export const getAverageExpireTime = async(req,res)=>{
	const days = parseInt(req.query.days) || 30;
    const now = new Date();

    const currentStart = new Date(now);
    currentStart.setDate(now.getDate() - days);

    const previousStart = new Date(currentStart);
    previousStart.setDate(currentStart.getDate() - days);

    // Helper function to calculate average expiration duration
    const calculateAverageExpireTime = async (startDate, endDate) => {
		const files = await File.find({
			createdAt: { $gte: startDate, $lt: endDate },
			expiresAt: { $exists: true }
		});

		if (files.length === 0) return 0;

		const totalDurationInMs = files.reduce((acc, file) => {
			const createdAt = new Date(file.createdAt);
			const expiresAt = new Date(file.expiresAt);
			return acc + (expiresAt - createdAt);
		}, 0);

		return totalDurationInMs / files.length / (1000 * 60 * 60 * 24); // days
    };

    const currentAvg = await calculateAverageExpireTime(currentStart, now);
    const previousAvg = await calculateAverageExpireTime(previousStart, currentStart);

    const change = currentAvg - previousAvg;
    const changeType = change > 0 ? 'increase' : change < 0 ? 'decrease' : 'no change';
    const percentageChange =
      previousAvg > 0
        ? ((change / previousAvg) * 100).toFixed(2)
        : currentAvg > 0
        ? 100
        : 0;

    res.status(200).json({
		currentAvg: parseFloat(currentAvg.toFixed(2)),
		previousAvg: parseFloat(previousAvg.toFixed(2)),
		changeType,
		percentageChange: `${percentageChange}%`,
    });
}

export const getUploadingChart = async(req,res)=>{
	const { chartType = 'last7days' } = req.query;
	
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

	// Group by day using aggregation
	const groupFormat = {
		today: { $hour: '$createdAt' },
		yesterday: { $hour: '$createdAt' },
		last7days: {
			$dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
		},
		last30days: {
			$dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
		},
		last365days: {
			$dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
		},
	};

	const data = await File.aggregate([
		{
			$match: {
			createdAt: {
				$gte: startDate,
				$lt: endDate,
			},
			},
		},
		{
			$group: {
			_id: groupFormat[chartType],
			count: { $sum: 1 },
			},
		},
		{
			$sort: { _id: 1 },
		},
	]);

	// Format for chart: labels + counts
	const labels = data.map(item => item._id);
	const counts = data.map(item => item.count);

	res.status(200).json({success:true,message:"Chart data fetched successfully", labels, counts });
}



export const fetchRecentFiles = async(req,res)=>{
	const files = await File.find({}).sort({ createdAt: -1 }).populate('userId').limit(10);
	res.status(200).json(files);
}

export const removeUserById = async(req,res)=>{
	const { id } = req.params;

	const user = await User.findByIdAndDelete(id);
	res.status(200).json({ message: 'User removed successfully', userId: user._id });
}
export const banUserById = async(req,res)=>{
	const { id } = req.params;
	const user = await User.findById(id);
	if (!user) return res.status(404).json({ message: 'User not found' });
	user.isBanned = !user.isBanned;
	const updatedUser = await user.save();
	res.status(200).json({ message: user.isBanned ? 'User banned successfully' : 'User unbanned successfully', userId: updatedUser._id ,isBanned: updatedUser.isBanned});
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
}

export const getNewUsersPerDay = async (req, res) => {
    const days = parseInt(req.query.days) || 7;
    const today = new Date();
    const startDate = new Date();
    startDate.setDate(today.getDate() - days + 1);
    startDate.setHours(0, 0, 0, 0);

    // Group users by day
    const data = await User.aggregate([
        {
            $match: {
                role: 'user',
                createdAt: { $gte: startDate, $lt: today }
            }
        },
        {
            $group: {
                _id: {
                    $dateToString: { format: "%Y-%m-%d", date: "$createdAt" }
                },
                count: { $sum: 1 }
            }
        },
        { $sort: { _id: 1 } }
    ]);

    // Fill missing days with zero
    const result = [];
    for (let i = 0; i < days; i++) {
        const d = new Date(startDate);
        d.setDate(startDate.getDate() + i);
        const label = d.toISOString().slice(0, 10);
        const found = data.find(item => item._id === label);
        result.push({ date: label, count: found ? found.count : 0 });
    }
    res.status(200).json({
        success: true,
        message: "New users per day fetched successfully",
        data: result
    });
};

export const getTotalUploadsPerDay = async (req, res) => {
    const days = parseInt(req.query.days) || 7;
    const today = new Date();
    const startDate = new Date();
    startDate.setDate(today.getDate() - days + 1);
    startDate.setHours(0, 0, 0, 0);

    // Group files by day
    const data = await File.aggregate([
        {
            $match: {
                createdAt: { $gte: startDate, $lt: today }
            }
        },
        {
            $group: {
                _id: {
                    $dateToString: { format: "%Y-%m-%d", date: "$createdAt" }
                },
                count: { $sum: 1 }
            }
        },
        { $sort: { _id: 1 } }
    ]);

    // Fill missing days with zero
    const result = [];
    for (let i = 0; i < days; i++) {
        const d = new Date(startDate);
        d.setDate(startDate.getDate() + i);
        const label = d.toISOString().slice(0, 10);
        const found = data.find(item => item._id === label);
        result.push({ date: label, count: found ? found.count : 0 });
    }

    res.status(200).json({
        success: true,
        message: "Total uploads per day fetched successfully",
        data: result
    });
};

export const getUserGrowthRate = async (req, res) => {
    const days = parseInt(req.query.days) || 7;
    const now = new Date();
    const currentPeriodStart = new Date(now);
    currentPeriodStart.setDate(now.getDate() - days);

    const previousPeriodStart = new Date(currentPeriodStart);
    previousPeriodStart.setDate(previousPeriodStart.getDate() - days);

    // Get user count for current period
    const currentPeriodCount = await User.countDocuments({
        role: 'user',
        createdAt: { $gte: currentPeriodStart, $lt: now },
    });

    // Get user count for previous period
    const previousPeriodCount = await User.countDocuments({
        role: 'user',
        createdAt: { $gte: previousPeriodStart, $lt: currentPeriodStart },
    });

    // Calculate growth rate
    const growthRate =
        previousPeriodCount > 0
            ? ((currentPeriodCount - previousPeriodCount) / previousPeriodCount * 100).toFixed(2)
            : currentPeriodCount > 0
            ? 100
            : 0;

    res.status(200).json({
        success: true,
        message: "User growth rate fetched successfully",
		data:{
			currentPeriodCount,
			previousPeriodCount,
			growthRate: `${growthRate}%`
		}
    });
};

export const getVisitorEngament = async (req, res) => {
    try {
        const days = parseInt(req.query.days, 10) || 7;
        const now = new Date();
        const startDate = new Date();
        startDate.setDate(now.getDate() - days + 1);
        startDate.setHours(0, 0, 0, 0);

        // Aggregate by session day using Engagement.sessions
        const agg = await Engagement.aggregate([
            // Only documents that have sessions in the range (or firstVisit in range for first-time calc)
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
                    pagesCount: {
                        $cond: [{ $isArray: "$sessions.pages" }, { $size: "$sessions.pages" }, 0]
                    },
                    device: "$sessions.device"
                }
            },
            // Group unique visitors per day, and sum metrics
            {
                $group: {
                    _id: "$day",
                    visitors: {
                        $addToSet: { visitorId: "$visitorId", firstVisitDay: "$firstVisitDay" }
                    },
                    totalSessions: { $sum: 1 },
                    totalDuration: { $sum: "$duration" },
                    totalPages: { $sum: "$pagesCount" },
                    desktop: { $sum: { $cond: [{ $eq: ["$device", "desktop"] }, 1, 0] } },
                    mobile: { $sum: { $cond: [{ $eq: ["$device", "mobile"] }, 1, 0] } },
                    tablet: { $sum: { $cond: [{ $eq: ["$device", "tablet"] }, 1, 0] } },
                    other: { $sum: { $cond: [{ $eq: ["$device", "other"] }, 1, 0] } }
                }
            },
            // Compute firstTime vs repeat from visitors set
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
        ]);

        // Build full range with zero-fill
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

        return res.status(200).json({
            success: true,
            message: "Visitor engagement data fetched successfully",
            data: result
        });
    } catch (err) {
        logger.error("getVisitorEngament error:", err);
        return res.status(500).json({ success: false, message: "Server error", error: err?.message });
    }
};

export const getMostActiveFileSharers = async (req, res) => {
    const limit = parseInt(req.query.limit) || 10;

    // Aggregate files by uploadedBy (email), count uploads
    const data = await File.aggregate([
        {
            $group: {
                _id: "$uploadedBy", // email field
                count: { $sum: 1 }
            }
        },
        { $sort: { count: -1 } },
        { $limit: limit }
    ]);

    // Format result
    const result = data.map(item => ({
        email: item._id,
        uploads: item.count
    }));

    res.status(200).json({
        success: true,
        message: "Most active file sharers fetched successfully",
        data: result
    });
};

export const getFolderUploadFrequency = async (req, res) => {
    const days = parseInt(req.query.days) || 7;
    const now = new Date();
    const startDate = new Date();
    startDate.setDate(now.getDate() - days + 1);
    startDate.setHours(0, 0, 0, 0);

    // Find all files of type 'folder' uploaded in the last N days
    const folderFiles = await File.find({
        fileType: 'folder',
        createdAt: { $gte: startDate, $lt: now }
    });

    // Group by folderId and count files in each folder
    const frequency = {};

    folderFiles.forEach(file => {
        const folderId = file.fileId;
        if (!frequency[folderId]) frequency[folderId] = 0;
        frequency[folderId]++;
    });

    // Format result as array of { folderId, count }
    const result = Object.entries(frequency).map(([folderId, count]) => ({
        folderId,
        count
    }));

    res.status(200).json({
        success: true,
        message: `Folder upload frequency for last ${days} days fetched successfully`,
        data: result
    });
};