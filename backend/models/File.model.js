
import mongoose from "mongoose";
import 'dotenv/config';
const { Schema } = mongoose;

export const getCollectionSuffix = () => {
	const env = process.env.NODE_ENV;
	if (env === 'production') return 'prod';
	if (env === 'development') return 'dev';
	return 'dev';
};

const collectionName = `files_${getCollectionSuffix()}`;

const fileSchema = new Schema(
	{
		fileId: { type: String, required: true, index: true },
		filename: { type: String, required: true },
		fileType: { type: String, enum: ["file", "folder"], default: "file" },
		size: { type: Number },
		note: { type: String },

		uploadedBy: { type: String },
		userId: { type: Schema.Types.ObjectId, ref: "User" },
		dropZoneProxyUserId: { type: Schema.Types.ObjectId, ref: "User" },

		filePath: { type: String, required: true },
		fileUrl: { type: String, required: true },
		folderPath: { type: String, default: "" },

		sendingEmail: [{ type: String }],
		sharedWith: { type: Number, default: 0 },
		customLink: { type: String, unique: true, sparse: true, index: true },
		shareUrl: { type: String },
		uniqueId: { type: String, default: null },
		shareCount: { type: Number, default: 0 },
		downloadCount: { type: Number, default: 0 },

		uploadedAt: { type: Date, default: Date.now },
		expiresAt: { type: Date },
		requiredAccess: { type: Boolean, default: false },
		accessOtp: { type: String, default: null },

		encrypted: { type: Boolean, default: false },
		password: { type: String },
		encryptedKey: { type: String },
		encryptionIv: { type: String },
		iv: { type: String },
		contentHash: { type: String },

		isLocked: { type: Boolean, default: false },
		unlockTime: { type: Date, default: null },

		deleteAfterDownload: { type: Boolean, default: false },
		inactivityDays: { type: Number, default: null },
		lastAccessAt: { type: Date, default: Date.now },
		autoExtend: { type: Boolean, default: false },
		autoExtendThreshold: { type: Number, default: 5 },
		autoExtendBy: { type: String, default: "1d" },
		autoExtendedCount: { type: Number, default: 0 },

		deleteAfterFirstView: { type: Boolean, default: false },
		maxAccesses: { type: Number, default: null },

		brandingPreset: { type: String, ref: "BrandingPreset", default: null },

		dropzoneFile: { type: Boolean, default: false },
		dropZoneProxyUserId: { type: Schema.Types.ObjectId, ref: "User" },		
	},
	{
		timestamps: true,
		minimize: true,
		versionKey: false,
	}
);

fileSchema.index({ uploadedAt: -1 });
fileSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0, partialFilterExpression: { expiresAt: { $exists: true } } });
fileSchema.index({ fileId: 1, userId: 1 });
fileSchema.index({ shareUrl: 1 });
fileSchema.index({ contentHash: 1 });

fileSchema.methods.isExpired = function () {
  	return this.expiresAt && this.expiresAt < new Date();
};

fileSchema.methods.incrementDownload = async function () {
	this.downloadCount += 1;
	this.lastAccessAt = new Date();
	await this.save();
};

const File = mongoose.model("File", fileSchema, collectionName);
export default File;