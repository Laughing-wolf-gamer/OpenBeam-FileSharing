import mongoose from "mongoose";

const mediaSchema = new mongoose.Schema({
	name: { type: String, required: true },
	type: { type: String, required: true },
	size: { type: Number, required: true },
	category: { type: String, enum: ['backgrounds', 'logos', 'blog-images','profile-photo', 'documents', 'videos','uncategorized'], default: 'uncategorized' },
	public_id: { type: String, default:'' },
	url: { type: String, required: true },
	uploadedBy:{type:String}
},{timestamps:true});

const Media = mongoose.model("Media", mediaSchema);

export default Media;