
import mongoose from "mongoose";
import 'dotenv/config';
import logger from "../lib/winston.utils.js";
import FileUploadBackup, { computeFileUploadBackupExpiresAt } from "./files.upload.backup.js";
const { Schema } = mongoose;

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
		workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', index: true, default: null },
		workspaceSectionId: { type: String, default: null },
		workspacePinned: { type: Boolean, default: false },
		workspaceReviewStatus: { type: String, default: 'needs-review' },
		workspaceOrderIndex: { type: Number, default: 0 },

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
fileSchema.index({ expiresAt: 1 }, { partialFilterExpression: { expiresAt: { $exists: true } } });
fileSchema.index({ fileId: 1, userId: 1 });
fileSchema.index({ shareUrl: 1 });
fileSchema.index({ contentHash: 1 });
fileSchema.index({ workspaceId: 1, workspacePinned: -1, workspaceOrderIndex: 1 });

const backupFilesBeforeDelete = async (files) => {
	const list = Array.isArray(files) ? files : [files];
	const filtered = list.filter(Boolean);
	if (filtered.length === 0) return;

	const now = new Date();
	const expiresAt = computeFileUploadBackupExpiresAt(now);
	const backups = filtered.map((file) => ({
		fileId: file.fileId,
		filename: file.filename,
		fileType: file.fileType,
		size: file.size,
		note: file.note,
		uploadedBy: file.uploadedBy,
		userId: file.userId,
		uploadedAt: file.createdAt || null,
		deletedAt: now,
		originalExpiresAt: file.expiresAt || null,
		status: file.expiresAt && new Date(file.expiresAt) <= now ? 'expired' : 'deleted',
		downloadCount: file.downloadCount ?? null,
		lastAccessAt: file.lastAccessAt || null,
		expiresAt,
	}));

	try {
		await FileUploadBackup.insertMany(backups, { ordered: false });
	} catch (err) {
		logger.warn(`[FILE][BACKUP] Failed creating delete backup: ${err.message}`);
	}
};

const backupFromFilterBeforeDelete = async (model, filter, { single } = { single: false }) => {
	const projection = {
		fileId: 1,
		filename: 1,
		fileType: 1,
		size: 1,
		note: 1,
		uploadedBy: 1,
		userId: 1,
		createdAt: 1,
		downloadCount: 1,
		lastAccessAt: 1,
		expiresAt: 1,
	};

	if (single) {
		const file = await model.findOne(filter).select(projection).lean();
		await backupFilesBeforeDelete(file);
		return;
	}

	const files = await model.find(filter).select(projection).lean();
	await backupFilesBeforeDelete(files);
};

fileSchema.pre('deleteOne', { document: true, query: false }, async function () {
	await backupFilesBeforeDelete(this);
});

fileSchema.pre('deleteOne', { document: false, query: true }, async function () {
	await backupFromFilterBeforeDelete(this.model, this.getFilter(), { single: true });
});

fileSchema.pre('deleteMany', { document: false, query: true }, async function () {
	await backupFromFilterBeforeDelete(this.model, this.getFilter(), { single: false });
});

fileSchema.pre('findOneAndDelete', { document: false, query: true }, async function () {
	await backupFromFilterBeforeDelete(this.model, this.getFilter(), { single: true });
});

fileSchema.pre('findOneAndRemove', { document: false, query: true }, async function () {
	await backupFromFilterBeforeDelete(this.model, this.getFilter(), { single: true });
});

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
