import mongoose from 'mongoose';

const BrandingPresetSchema = new mongoose.Schema({
	_id: { type: String },
	fileId:{type:String},
	primaryColor: String,
	backgroundStart: String,
	backgroundEnd: String,
	textColor: String,
	logoUrl: String,
	backgroundUrl: String,
	createdAt: { type: Date, default: Date.now },
	userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: false }
},{ _id: false });

export const BrandingPreset = mongoose.model('BrandingPreset', BrandingPresetSchema);
