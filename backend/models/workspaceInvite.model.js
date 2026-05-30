import mongoose from 'mongoose';

const workspaceInviteSchema = new mongoose.Schema({
	workspaceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
	token: { type: String, required: true, unique: true, index: true },
	createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
	roleOnJoin: { type: String, enum: ['admin', 'editor', 'uploader', 'reviewer', 'viewer'], default: 'viewer' },
	maxUses: { type: Number, default: 0 },
	usesCount: { type: Number, default: 0 },
	expiresAt: { type: Date, default: null, index: true },
	revokedAt: { type: Date, default: null },
}, { timestamps: true });

workspaceInviteSchema.index({ workspaceId: 1, revokedAt: 1, expiresAt: 1 });

const WorkspaceInvite = mongoose.model('WorkspaceInvite', workspaceInviteSchema);
export default WorkspaceInvite;