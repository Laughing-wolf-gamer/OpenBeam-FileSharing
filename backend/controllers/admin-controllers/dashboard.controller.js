import mongoose from "mongoose";
import File from "../../models/File.model.js";
import User from "../../models/user.model.js";


export const getAllUser = async(req,res)=>{
	const{page = 1,limit = 10,keyWord,sortBy} = req.query
	// console.log("query: ",req.query);
	const pageInt = parseInt(page) || 1;     // default to page 1
    const limitInt = parseInt(limit) || 5;  // default to 10 items per page
	const filter = {}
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

	if (keyWord?.trim()) {
		const keyword = keyWord.trim();
		console.log("Keyword:", keyword);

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

    const users = await User.find(filter)
      .sort(sort) // optional: newest first
      .skip(skip)
      .limit(limitInt);

    const total = await User.countDocuments(); // total for pagination UI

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
      createdAt: { $gte: currentPeriodStart, $lt: now },
    });

    // Get user count for previous period
    const previousPeriodCount = await User.countDocuments({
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

	res.status(200).json({ labels, counts });
}



export const fetchRecentFiles = async(req,res)=>{
	const files = await File.find({}).sort({ createdAt: -1 }).populate('userId').limit(10);
	res.status(200).json(files);
}
