import mongoose from 'mongoose';

const workspaceSectionSchema = new mongoose.Schema({
	sectionId: { type: String, required: true },
	name: { type: String, required: true },
	color: { type: String, default: '#0ea5e9' },
	orderIndex: { type: Number, default: 0 },
	isPinned: { type: Boolean, default: false },
}, { _id: false });

const workspaceSchema = new mongoose.Schema({
	name: { type: String, required: true, trim: true },
	slug: { type: String, required: true, unique: true, index: true },
	description: { type: String, default: '' },
	brandColor: { type: String, default: '#0ea5e9' },
	ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
	status: { type: String, enum: ['active', 'archived', 'deletion_scheduled', 'deleted'], default: 'active', index: true },
	isPremiumCreated: { type: Boolean, default: true },
	allowUploads: { type: Boolean, default: true },
	allowComments: { type: Boolean, default: true },
	allowJoinByInvite: { type: Boolean, default: true },
	lockUploads: { type: Boolean, default: false },
	reviewEnabled: { type: Boolean, default: true },
	maxMembers: { type: Number, default: 25 },
	storageQuotaBytes: { type: Number, default: 25 * 1024 * 1024 * 1024 },
	autoArchiveAfterDays: { type: Number, default: 14 },
	retentionDays: { type: Number, default: 7 },
	inviteCode: { type: String, unique: true, sparse: true, index: true },
	inviteUrl: { type: String, default: '' },
	pinnedFileIds: [{ type: String }],
	sections: { type: [workspaceSectionSchema], default: [] },
	lastActivityAt: { type: Date, default: Date.now, index: true },
	archivedAt: { type: Date, default: null },
	deletionDueAt: { type: Date, default: null },
	deletedAt: { type: Date, default: null },
}, { timestamps: true });

workspaceSchema.index({ ownerId: 1, status: 1 });
workspaceSchema.index({ lastActivityAt: -1 });

const Workspace = mongoose.model('Workspace', workspaceSchema);
export default Workspace;