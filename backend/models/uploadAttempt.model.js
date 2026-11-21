import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const FileMetaSchema = new Schema(
	{
		clientId: { type: String },
		name: { type: String, required: true },
		size: { type: Number, required: true, min: 0 },
		type: { type: String },
		// For folder uploads
		relativePath: { type: String }, // e.g. "nested/dir/file.txt"
	},
	{ _id: false }
);

const UploadAttemptSchema = new Schema(
	{
		userId: { type: Schema.Types.ObjectId, ref: 'User', index: true, sparse: true },
		authenticated: Boolean,
		uniqueId: { type: String, index: true, sparse: true },
		guestEmail: { type: String, index: true, sparse: true },
		recipientEmails: { type: [String], default: [] },

		files: { type: [FileMetaSchema], default: [] },
		totalFiles: { type: Number, default: 0, min: 0 },
		totalBytes: { type: Number, default: 0, min: 0 },

		note: { type: String },
		uploadAsSingleArchive: Boolean,
		zipMerged: { type: Boolean, default: false },

		// Scope of upload
		scope: {
			type: String,
			enum: ['file', 'folder'],
			default: 'file',
			index: true,
		},
		// Folder metadata (when scope === 'folder')
		folderId: { type: String, sparse: true },
		folderName: { type: String },

		status: {
			type: String,
			enum: ['started', 'success', 'failed', 'canceled'],
			default: 'started',
			index: true,
		},
		progress: { type: Number, default: 0, min: 0, max: 100 },

		attribution: { type: Schema.Types.Mixed, select: false },
		mergedFileIds: { type: [String], default: undefined },
		folderMergeVerified: Boolean,
		conversionRecordedAt: Date,
		shareIds: { type: [String], default: [] }, // share links produced
		errorMessage: { type: String },

		ipAddress: { type: String },
		userAgent: { type: String },

		startedAt: { type: Date, default: Date.now, index: true },
		endedAt: { type: Date },
		env: { type: String, index: true }, // environment (development, production, etc.)
		expiresAt: { type: Date, index: true },
	},
	{ timestamps: true }
);

UploadAttemptSchema.index({ createdAt: -1 });
UploadAttemptSchema.index({ status: 1, createdAt: -1 });
UploadAttemptSchema.index({ scope: 1, createdAt: -1 });

const UploadAttempt = mongoose.models.UploadAttempt || model('UploadAttempt', UploadAttemptSchema);
export default UploadAttempt;
export async function recordUploadMerge(req, scope, resultId, count = 1) {
	const { attemptId, uniqueId } = req.body;
	if (typeof attemptId !== 'string' || !mongoose.isValidObjectId(attemptId) || typeof uniqueId !== 'string' || !uniqueId) return;
	try {
		await UploadAttempt.updateOne({
			_id: attemptId,
			scope,
			uniqueId,
			...(req.user?.id ? { userId: req.user.id } : { authenticated: false }),
			status: 'started',
			...(scope === 'folder' ? { folderId: resultId, totalFiles: count } : {}),
		}, scope === 'folder' ? { $set: { folderMergeVerified: true } } : { $addToSet: { mergedFileIds: resultId } });
	} catch {
		// Tracking failure must not invalidate the saved upload.
	}
}
