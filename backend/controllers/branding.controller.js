import crypto from 'crypto';
import { BrandingPreset } from '../models/brandingPreset.model.js';

function genId(){
  	return crypto.randomBytes(6).toString('base64').replace(/[^a-zA-Z0-9]/g,'').slice(0,8);
}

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
	console.log("Creating branding preset with images:", images,req.body);
	const id = genId();
	let allImages = [];
	if(names !== undefined && images && Array.isArray(images) && images.length > 0){
		const imagesNames = Array.isArray(names) ? names : [names];
		allImages = imagesNames.map((name, index) => ({
			name,
			url: images[index]?.secure_url || '',
		}));
	}
	await BrandingPreset.create({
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
	res.status(200).json({ success:true, id });
};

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
