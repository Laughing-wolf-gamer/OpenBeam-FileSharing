import mongoose from 'mongoose';

const workspaceMemberSchema = new mongoose.Schema({
	workspaceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
	userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
	role: { type: String, enum: ['owner', 'admin', 'editor', 'uploader', 'reviewer', 'viewer'], default: 'viewer', index: true },
	permissions: {
		canUpload: { type: Boolean, default: true },
		canComment: { type: Boolean, default: true },
		canAnnotate: { type: Boolean, default: true },
		canPin: { type: Boolean, default: false },
		canArchive: { type: Boolean, default: false },
		canManageMembers: { type: Boolean, default: false },
		canReview: { type: Boolean, default: true },
	},
	joinedAt: { type: Date, default: Date.now },
	leftAt: { type: Date, default: null },
	lastSeenAt: { type: Date, default: Date.now },
	invitedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
}, { timestamps: true });

workspaceMemberSchema.index({ workspaceId: 1, userId: 1 }, { unique: true });

const WorkspaceMember = mongoose.model('WorkspaceMember', workspaceMemberSchema);
export default WorkspaceMember;