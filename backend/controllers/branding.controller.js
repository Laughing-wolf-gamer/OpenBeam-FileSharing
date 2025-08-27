import { BrandingPreset } from '../models/brandingPreset.model.js';
import { generateId } from '../lib/other.utils.js';
import File from '../models/File.model.js';


export const createBrandingPreset = async (req,res) => {
	const images = req.sizesWithImages;
	const {
		fileId,
		primaryColor, 
		backgroundStart, 
		backgroundEnd, 
		textColor,
		names,
	} = req.body;
	const id = generateId();
	let allImages = [];
	if(names !== undefined && images && Array.isArray(images) && images.length > 0){
		const imagesNames = Array.isArray(names) ? names : [names];
		allImages = imagesNames.map((name, index) => ({
			name,
			url: images[index]?.secure_url || '',
		}));
	}
	const newBranding = await BrandingPreset.create({
		_id: id,
		fileId,
		primaryColor, 
		backgroundStart,
		backgroundEnd,
		textColor,
		logoUrl:allImages.find(f => f.name === 'logo')?.url || '',
		backgroundUrl:allImages.find(f => f.name === 'background')?.url || '',
		userId: req.user?.id
	});
	const file = await File.findOneAndUpdate({fileId}, { brandingPreset: newBranding._id });
	res.status(200).json({ success:true,message:"Branding preset created successfully", id });
};

export const fetchAllBranding = async(req,res)=>{
	const {page,limit} = req.query;
	const pageInt = parseInt(page) || 1;
	const limitInt = parseInt(limit) || 10;
	const filter = {};
	if(req.query.dateFrom){
		filter.createdAt = { $gte: new Date(req.query.dateFrom) };
	}

	if(req.query.dateTo){
		filter.createdAt = { $lte: new Date(req.query.dateTo) };
	}

	if(req.query.keyword && req.query.keyword !== '') {
		filter.fileId = { $regex: req.query.keyword, $options: 'i' };
		filter.primaryColor = { $regex: req.query.keyword, $options: 'i' };
		filter.backgroundStart = { $regex: req.query.keyword, $options: 'i' };
		filter.backgroundEnd = { $regex: req.query.keyword, $options: 'i' };
		filter.textColor = { $regex: req.query.keyword, $options: 'i' };
	}
	const[brandingPresets, total] = await Promise.all([
		BrandingPreset.find(filter)
			.skip((pageInt - 1) * limitInt)
			.limit(limitInt)
			.sort({ createdAt: -1 }).populate("userId", "name email").lean(),
		BrandingPreset.countDocuments(filter)
	]);

	res.status(200).json({
		success: true,
		message: 'Fetched all branding presets',
		presets: brandingPresets,
		meta: {
			total,
			page:pageInt,
			limit:limitInt,
			totalPages: Math.ceil(total / limitInt)
		}
	});
}

export const deleteBrandingPreset = async (req,res) => {
	const { id } = req.params;
	const preset = await BrandingPreset.findByIdAndDelete(id);
	if(!preset) return res.status(404).json({ success:false, message:'Not found'});
	console.log("Deleting branding preset: ", id);
	res.status(200).json({ success:true, message:'Deleted branding preset',id });
}

export const deleteAllBrandingPresets = async (req,res) => {
	await BrandingPreset.deleteMany({});
	res.status(200).json({ success:true, message:'Deleted all branding presets' });
}
export const deleteBulkBrandingPresets = async (req,res) => {
	const { ids } = req.body;
	if(!Array.isArray(ids) || ids.length === 0) {
		return res.status(400).json({ success:false, message:'Invalid request' });
	}
	await BrandingPreset.deleteMany({ _id: { $in: ids } });
	res.status(200).json({ success:true, message:'Deleted branding presets', ids });
}

export const getBrandingPreset = async (req,res) => {
	const { id } = req.params;
	const preset = await BrandingPreset.findById(id).lean();
	if(!preset) return res.status(404).json({ success:false, message:'Not found'});
	res.status(200).json({
		success:true,
		message:'Loaded branding preset',
		preset: {
			primaryColor: preset.primaryColor,
			backgroundStart: preset.backgroundStart,
			backgroundEnd: preset.backgroundEnd,
			textColor: preset.textColor,
			logoUrl: preset.logoUrl,
			backgroundUrl: preset.backgroundUrl
		}
	});
};
