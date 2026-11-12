import mongoose from "mongoose";

const collectionName = "files_upload_backup";

const getBackupTtlDays = () => {
	const raw = process.env.FILE_DELETE_BACKUP_TTL_DAYS ?? process.env.FILE_UPLOAD_BACKUP_TTL_DAYS ?? 30;
	const days = Number(raw);
	if (!Number.isFinite(days) || days <= 0) return 30;
	return days;
};

export const computeFileUploadBackupExpiresAt = (now = new Date()) => {
	const ttlDays = getBackupTtlDays();
	return new Date(now.getTime() + ttlDays * 24 * 60 * 60 * 1000);
};

const fileUploadBackupSchema = new mongoose.Schema({
	fileId: { type: String, required: true, index: true },
	filename: { type: String, required: true },
	fileType: { type: String, enum: ["file", "folder"], default: "file" },
	size: { type: Number },
	note: { type: String },
	uploadedBy: { type: String },
	userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
	uploadedAt: { type: Date, default: null },
	deletedAt: { type: Date, default: Date.now },
	originalExpiresAt: { type: Date, default: null },
	status: { type: String, enum: ['deleted', 'expired'], default: 'deleted' },
	downloadCount: { type: Number, default: null },
	lastAccessAt: { type: Date, default: null },
	expiresAt: { type: Date, required: true, default: () => computeFileUploadBackupExpiresAt() },
},{timestamps: true});

fileUploadBackupSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
fileUploadBackupSchema.index({ userId: 1, createdAt: -1 });

const FileUploadBackup = mongoose.model("FileUploadBackup", fileUploadBackupSchema, collectionName);
export default FileUploadBackup;
