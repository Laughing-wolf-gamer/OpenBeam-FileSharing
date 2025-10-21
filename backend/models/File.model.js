// models/File.js
import mongoose from "mongoose";

const { Schema } = mongoose;

const fileSchema = new Schema(
	{
		// 🔹 Basic Info
		fileId: { type: String, required: true, index: true },
		filename: { type: String, required: true },
		fileType: { type: String, enum: ["file", "folder"], default: "file" },
		size: { type: Number },
		note: { type: String },

		// 🔹 User & Ownership
		uploadedBy: { type: String },
		userId: { type: Schema.Types.ObjectId, ref: "User" },
		dropZoneProxyUserId: { type: Schema.Types.ObjectId, ref: "User" },

		// 🔹 Paths & URLs
		filePath: { type: String, required: true },
		fileUrl: { type: String, required: true },
		folderPath: { type: String, default: "" },

		// 🔹 Sharing & Access
		sendingEmail: [{ type: String }],
		sharedWith: { type: Number, default: 0 },
		shareUrl: { type: String },
		uniqueId: { type: String, default: null },
		shareCount: { type: Number, default: 0 },
		downloadCount: { type: Number, default: 0 },

		// 🔹 Expiry & Access Control
		uploadedAt: { type: Date, default: Date.now },
		expiresAt: { type: Date },
		requiredAccess: { type: Boolean, default: false },
		accessOtp: { type: String, default: null },

		// 🔹 Encryption & Security
		encrypted: { type: Boolean, default: false },
		password: { type: String },
		encryptedKey: { type: String },
		encryptionIv: { type: String },
		iv: { type: String },
		contentHash: { type: String }, // SHA256 (after encryption if applicable)

		// 🔹 Locking
		isLocked: { type: Boolean, default: false },
		unlockTime: { type: Date, default: null },

		// 🔹 Smart Expiry & Activity
		deleteAfterDownload: { type: Boolean, default: false },
		inactivityDays: { type: Number, default: null },
		lastAccessAt: { type: Date, default: Date.now },
		autoExtend: { type: Boolean, default: false },
		autoExtendThreshold: { type: Number, default: 5 },
		autoExtendBy: { type: String, default: "1d" },
		autoExtendedCount: { type: Number, default: 0 },

		// 🔹 Ephemeral Sharing
		deleteAfterFirstView: { type: Boolean, default: false },
		maxAccesses: { type: Number, default: null },

		// 🔹 Branding
		brandingPreset: { type: String, ref: "BrandingPreset", default: null },
	},
	{
		timestamps: true,
		minimize: true, // avoid storing empty objects
		versionKey: false, // remove __v
	}
);

// 🧩 Indexes for faster queries
fileSchema.index({ uploadedAt: -1 });
fileSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0, partialFilterExpression: { expiresAt: { $exists: true } } });
fileSchema.index({ fileId: 1, userId: 1 });
fileSchema.index({ shareUrl: 1 });
fileSchema.index({ contentHash: 1 });

// 🔹 Optional helper methods (future scalability)
fileSchema.methods.isExpired = function () {
  	return this.expiresAt && this.expiresAt < new Date();
};

fileSchema.methods.incrementDownload = async function () {
	this.downloadCount += 1;
	this.lastAccessAt = new Date();
	await this.save();
};

const File = mongoose.model("File", fileSchema);
export default File;
