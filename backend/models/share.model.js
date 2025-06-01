import mongoose from "mongoose";

const shareSchema = new mongoose.Schema({
	shareId: { type: String, required: true },
	fileId: { type: String, required: true },
	email: { type: String, required: true },
	expirationDate: { type: Date, required: true },
	downloadCount: { type: Number, default: 0 },
},{timestamps:true});
const Share = mongoose.model('Share', shareSchema);
export default Share;