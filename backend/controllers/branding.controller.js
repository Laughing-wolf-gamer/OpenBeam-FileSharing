import crypto from 'crypto';
import { BrandingPreset } from '../models/brandingPreset.model.js';
import { cloudinary } from '../lib/cloudinary.utils.js';

function genId(){
  	return crypto.randomBytes(6).toString('base64').replace(/[^a-zA-Z0-9]/g,'').slice(0,8);
}

export const createBrandingPreset = async (req,res) => {
	const { primaryColor, backgroundStart, backgroundEnd, textColor } = req.body;
	const files = req.files || {};
	let logoUrl, backgroundUrl;
	const uploadOne = async (file) => {
		if(!file) return undefined;
		const dataUri = `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
		const result = await cloudinary.uploader.upload(dataUri, { resource_type:'image', format:'webp', quality:'auto' });
		return result.secure_url;
	};
	if(files.logo?.[0]) logoUrl = await uploadOne(files.logo[0]);
	if(files.background?.[0]) backgroundUrl = await uploadOne(files.background[0]);
	const id = genId();
	await BrandingPreset.create({
		_id: id,
		primaryColor, 
		backgroundStart,
		backgroundEnd,
		textColor,
		logoUrl, 
		backgroundUrl,
		userId: req.user?._id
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
