import Media from "../../models/media.model.js";

export const generateBGImageLink = async(req,res)=>{
	const image = req.image;
	if (!image) {
		return res.status(400).json({
			success: false,
			message: { text: "No file uploaded", type: 'error' },
		});
	}
	res.status(200).json({
		success: true,
		message: { text: "Background image link generated successfully", type: 'success' },
		url: image,
	});
}

export const createNewMedia = async(req, res) => {
	const file = req.uploadedFile;
	const fileMetaData = req.metadata || {};
	if (!file || file.length <= 0) {
		return res.status(400).json({
			success:false,
			message:{text:"No media files uploaded",type:'error'},
		});
	}
	await Media.create({
		url: file.url ?? file.secure_url,
		type: fileMetaData.resource_type || "image",
		size: fileMetaData.size ?? fileMetaData.byte ?? 0,
		name: fileMetaData.name || "",
		category: fileMetaData.category || "uncategorized",
		uploadedBy: fileMetaData.uploadedBy || "Unknown",
		secure: fileMetaData.secure || false
	})

	res.status(200).json({
		success: true,
		message: {text:"Media files uploaded successfully",type:'success'},
	});
}


export const deleteSingleMedia = async(req, res) => {
	const { id } = req.params;
	await Media.findByIdAndDelete(id);
	res.status(200).json({
		success: true,
		message: {text:"Media deleted successfully",type:'success'},
	});
};

export const deleteBulkMedia = async(req, res) => {
	const { ids } = req.body;
	if (!ids || !Array.isArray(ids) || ids.length === 0) {
		return res.status(400).json({
			success: false,
			message: "No media IDs provided",
		});
	}
	await Media.deleteMany({ _id: { $in: ids } });
	res.status(200).json({
		success: true,
		message: {text:"Media files deleted successfully",type:'success'},
	});
}

export const fetchAllMedia = async(req,res)=>{
	const{page = 1,limit = 10} = req.query;
	const pageInt = parseInt(page);
	const limitInt = parseInt(limit);
	const filter = {};
	const sort = { createdAt: -1 }; // Default sorting by newest
	if (req.query.category && req.query.category !== 'all') {
		filter.category = req.query.category;
	}
	if(req.query.type && req.query.type !== 'all') {
		filter.type = req.query.type;
	}
	if(req.query.keyword && req.query.keyword !== '') {
		filter.name = { $regex: req.query.keyword, $options: 'i' };
	}
	const[total, media] = await Promise.all([
		Media.countDocuments(filter),
		Media.find(filter).sort(sort).skip((pageInt - 1) * limitInt).limit(limitInt),
	]);
	res.status(200).json({
		success:true,
		message:{text:"Media fetched successfully",type:'info'},
		media,
		pagination: {
			total,
			page: pageInt,
			limit: limitInt,
			totalPages: Math.ceil(total / limitInt),
		},
	});
}