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
	const images = req.sizesWithImages;
	if (!images || images.length <= 0) {
		return res.status(400).json({
			success:false,
			message:{text:"No media files uploaded",type:'error'},
		});
	}
	const {
		names,
		secure,
		category,
		uploadedBy
	} = req.body;
	const imagesNames = Array.isArray(names) ? names : [names];
	const imagesSecure = Array.isArray(secure) ? secure : [secure];
	const uploadPromise = images.map(async(img,index) => {
	console.log("images: ",images,secure);
		await Media.create({
			url: imagesSecure[index] ? img.secure_url : img.url,
			size: img.bytes,
			type: img.resource_type || "image",
			name: imagesNames[index] || "",
			category: category || "uncategorized",
			uploadedBy: uploadedBy || "Unknown",
			secure: secure || false
		})
	});
	await Promise.all(uploadPromise);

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
		Media.find(filter).skip((pageInt - 1) * limitInt).limit(limitInt),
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