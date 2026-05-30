import mongoose from 'mongoose';

const annotationSchema = new mongoose.Schema({
	type: { type: String, default: 'note' },
	payload: { type: mongoose.Schema.Types.Mixed, default: {} },
}, { _id: false });

const workspaceCommentSchema = new mongoose.Schema({
	workspaceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
	fileId: { type: String, default: null, index: true },
	fileVersionId: { type: String, default: null, index: true },
	parentCommentId: { type: mongoose.Schema.Types.ObjectId, ref: 'WorkspaceComment', default: null, index: true },
	authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
	body: { type: String, required: true },
	annotation: { type: annotationSchema, default: () => ({ type: 'note', payload: {} }) },
	status: { type: String, enum: ['open', 'resolved', 'archived'], default: 'open', index: true },
	mentions: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
	reactionSummary: { type: mongoose.Schema.Types.Mixed, default: {} },
}, { timestamps: true });

workspaceCommentSchema.index({ workspaceId: 1, fileId: 1, createdAt: -1 });

const WorkspaceComment = mongoose.model('WorkspaceComment', workspaceCommentSchema);
export default WorkspaceComment;