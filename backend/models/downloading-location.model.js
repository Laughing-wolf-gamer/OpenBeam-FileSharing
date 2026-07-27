import mongoose from "mongoose";

const downloadingLocationSchema = new mongoose.Schema({
	fileId: { type: String, required: true },
	fileName: { type: String,default:"unknown"},
	location: {
		latitude: { type: Number, required: true },
		longitude: { type: Number, required: true },
		accuracy: { type: Number },
	},
	ipAddress: { type: String },
}, { timestamps: true });

export const DownloadingLocation = mongoose.model("DownloadingLocation", downloadingLocationSchema);
