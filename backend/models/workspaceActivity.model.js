import mongoose from 'mongoose';

const workspaceActivitySchema = new mongoose.Schema({
	workspaceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
	actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
	actionType: { type: String, required: true, index: true },
	entityType: { type: String, default: 'workspace' },
	entityId: { type: String, default: null },
	payload: { type: mongoose.Schema.Types.Mixed, default: {} },
}, { timestamps: true });

workspaceActivitySchema.index({ workspaceId: 1, createdAt: -1 });

const WorkspaceActivity = mongoose.model('WorkspaceActivity', workspaceActivitySchema);
export default WorkspaceActivity;