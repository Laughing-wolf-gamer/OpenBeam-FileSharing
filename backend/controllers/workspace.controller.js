import crypto from 'crypto';
import Workspace from '../models/workspace.model.js';
import WorkspaceMember from '../models/workspaceMember.model.js';
import WorkspaceInvite from '../models/workspaceInvite.model.js';
import WorkspaceComment from '../models/workspaceComment.model.js';
import WorkspaceActivity from '../models/workspaceActivity.model.js';
import File from '../models/File.model.js';
import User from '../models/user.model.js';
import logger from '../lib/winston.utils.js';
import redis from '../lib/connectRed.js';
import { deleteOneFileAndCleanup } from '../lib/fileDeletion.service.js';
import { UPLOAD_DIR } from '../middleware/uploader.middleware.js';
import { emitWorkspaceEvent } from '../lib/socket.controller.js';
import {
	SUBSCRIPTION_FEATURES,
	getEntitlementSnapshotForUser,
	hasEntitlement,
} from '../lib/subscriptionEntitlements.js';

const ROLE_ORDER = {
	viewer: 1,
	uploader: 2,
	reviewer: 3,
	editor: 4,
	admin: 5,
	owner: 6,
};

const canWriteRole = (role) => ROLE_ORDER[role] >= ROLE_ORDER.uploader;
const canManageRole = (role) => ROLE_ORDER[role] >= ROLE_ORDER.admin;

const getCurrentUser = async (userId) => {
	if (!userId) return null;
	return User.findById(userId).select('_id name email role hasActiveSubscription priceId profileImage').lean();
};

const slugify = (value) => String(value || 'workspace')
	.toLowerCase()
	.replace(/[^a-z0-9]+/g, '-')
	.replace(/^-+|-+$/g, '')
	.slice(0, 48) || 'workspace';

const makeInviteToken = () => crypto.randomBytes(12).toString('hex');

const getWorkspaceCounts = async (workspaceId) => {
	const [filesCount, commentsCount, membersCount, storageAgg] = await Promise.all([
		File.countDocuments({ workspaceId }),
		WorkspaceComment.countDocuments({ workspaceId }),
		WorkspaceMember.countDocuments({ workspaceId, leftAt: null }),
		File.aggregate([
			{ $match: { workspaceId } },
			{ $group: { _id: null, totalSize: { $sum: { $ifNull: ['$size', 0] } } } },
		]),
	]);

	return {
		filesCount,
		commentsCount,
		membersCount,
		storageBytes: storageAgg?.[0]?.totalSize || 0,
	};
};

const buildWorkspaceSummary = async (workspaceDoc) => {
	if (!workspaceDoc) return null;
	const workspace = workspaceDoc.toObject ? workspaceDoc.toObject() : workspaceDoc;
	const counts = await getWorkspaceCounts(workspace._id);
	return {
		...workspace,
		...counts,
	};
};

const ensureWorkspaceMember = async (workspaceId, userId) => {
	let member = await WorkspaceMember.findOne({ workspaceId, userId, leftAt: null });
	if (!member) {
		member = await WorkspaceMember.create({ workspaceId, userId, role: 'viewer' });
	}
	return member;
};

const assertWorkspaceReadAccess = async (workspaceId, userId) => {
	const workspace = await Workspace.findById(workspaceId);
	if (!workspace) {
		const error = new Error('Workspace not found');
		error.statusCode = 404;
		throw error;
	}
	if (workspace.status === 'deleted') {
		const error = new Error('Workspace not found');
		error.statusCode = 404;
		throw error;
	}
	const member = await WorkspaceMember.findOne({ workspaceId, userId, leftAt: null });
	if (!member && String(workspace.ownerId) !== String(userId)) {
		const error = new Error('You do not have access to this workspace');
		error.statusCode = 403;
		throw error;
	}
	return { workspace, member };
};

const assertWorkspaceWriteAccess = async (workspaceId, userId) => {
	const { workspace, member } = await assertWorkspaceReadAccess(workspaceId, userId);
	const role = String(member?.role || (String(workspace.ownerId) === String(userId) ? 'owner' : 'viewer'));
	if (!canWriteRole(role)) {
		const error = new Error('Write access required');
		error.statusCode = 403;
		throw error;
	}
	return { workspace, member, role };
};

const logActivity = async ({ workspaceId, actorId, actionType, entityType = 'workspace', entityId = null, payload = {} }) => {
	try {
		await WorkspaceActivity.create({ workspaceId, actorId, actionType, entityType, entityId, payload });
	} catch (err) {
		logger.warn('Workspace activity log failed', { message: err.message });
	}
};

const broadcastWorkspaceUpdate = (workspaceId, action, extra = {}) => {
	emitWorkspaceEvent(workspaceId, 'workspace:updated', {
		workspaceId: String(workspaceId),
		action,
		at: new Date().toISOString(),
		...extra,
	});
};

const workspaceIncludes = 'ownerId';

export const listMyWorkspaces = async (req, res) => {
	const user = await getCurrentUser(req.user?.id);
	if (!user) return res.status(401).json({ success: false, message: 'Unauthorized' });

	const memberships = await WorkspaceMember.find({ userId: user._id, leftAt: null })
		.populate({ path: 'workspaceId', select: 'name slug description brandColor status lastActivityAt archivedAt deletionDueAt allowUploads allowComments lockUploads inviteUrl ownerId createdAt updatedAt sections pinnedFileIds' })
		.lean();

	const ownWorkspaces = await Workspace.find({ ownerId: user._id }).lean();
	const byId = new Map();

	for (const membership of memberships) {
		if (membership?.workspaceId) {
			if (membership.workspaceId.status === 'deleted') continue;
			byId.set(String(membership.workspaceId._id), {
				...membership.workspaceId,
				role: membership.role,
			});
		}
	}

	for (const workspace of ownWorkspaces) {
		if (workspace.status === 'deleted') continue;
		if (!byId.has(String(workspace._id))) {
			byId.set(String(workspace._id), { ...workspace, role: 'owner' });
		}
	}

	const summaries = await Promise.all(Array.from(byId.values()).map(buildWorkspaceSummary));
	return res.json({ success: true, workspaces: summaries.filter(Boolean) });
};

export const createWorkspace = async (req, res) => {
	const user = await getCurrentUser(req.user?.id);
	if (!user) return res.status(401).json({ success: false, message: 'Unauthorized' });
	const entitlementSnapshot = req.entitlements || await getEntitlementSnapshotForUser(user);
	if (!hasEntitlement(entitlementSnapshot, SUBSCRIPTION_FEATURES.WORKSPACE_CREATE)) {
		return res.status(403).json({ success: false, code: 'PREMIUM_REQUIRED', message: 'Workspace creation is available to premium users only.' });
	}

	const { name, description = '', brandColor = '#0ea5e9', maxMembers = 25, storageQuotaBytes = 25 * 1024 * 1024 * 1024 } = req.body || {};
	if (!name || !String(name).trim()) {
		return res.status(400).json({ success: false, message: 'Workspace name is required.' });
	}

	const slugBase = slugify(name);
	const slug = `${slugBase}-${crypto.randomBytes(2).toString('hex')}`;
	const inviteCode = makeInviteToken();
	const inviteUrl = `${process.env.CLIENT_URL}/workspace/join/${inviteCode}`;

	const workspace = await Workspace.create({
		name: String(name).trim(),
		slug,
		description,
		brandColor,
		ownerId: user._id,
		isPremiumCreated: true,
		inviteCode,
		inviteUrl,
		maxMembers,
		storageQuotaBytes,
		lastActivityAt: new Date(),
		sections: [
			{ sectionId: 'inbox', name: 'Inbox', color: '#0ea5e9', orderIndex: 0, isPinned: true },
			{ sectionId: 'review', name: 'Review', color: '#f97316', orderIndex: 1, isPinned: false },
			{ sectionId: 'approved', name: 'Approved', color: '#22c55e', orderIndex: 2, isPinned: false },
		],
	});

	await WorkspaceMember.create({ workspaceId: workspace._id, userId: user._id, role: 'owner', permissions: { canUpload: true, canComment: true, canAnnotate: true, canPin: true, canArchive: true, canManageMembers: true, canReview: true } });
	await logActivity({ workspaceId: workspace._id, actorId: user._id, actionType: 'workspace.created', payload: { inviteCode } });

	return res.status(201).json({
		success: true,
		workspace: await buildWorkspaceSummary(workspace),
		inviteUrl,
	});
};

export const getWorkspaceById = async (req, res) => {
	const userId = req.user?.id;
	const { workspaceId } = req.params;
	const { workspace } = await assertWorkspaceReadAccess(workspaceId, userId);
	const [members, files, comments, activity, invites] = await Promise.all([
		WorkspaceMember.find({ workspaceId, leftAt: null }).populate('userId', 'name email profileImage role hasActiveSubscription').lean(),
		File.find({ workspaceId }).sort({ workspacePinned: -1, workspaceOrderIndex: 1, createdAt: -1 }).lean(),
		WorkspaceComment.find({ workspaceId }).sort({ createdAt: 1 }).populate('authorId', 'name email profileImage').lean(),
		WorkspaceActivity.find({ workspaceId }).sort({ createdAt: -1 }).limit(40).lean(),
		WorkspaceInvite.find({ workspaceId, revokedAt: null }).sort({ createdAt: -1 }).lean(),
	]);
	const summary = await buildWorkspaceSummary(workspace);
	return res.json({ success: true, workspace: summary, members, files, comments, activity, invites });
};

export const updateWorkspace = async (req, res) => {
	const userId = req.user?.id;
	const { workspaceId } = req.params;
	const workspace = await Workspace.findById(workspaceId);
	if (!workspace) return res.status(404).json({ success: false, message: 'Workspace not found' });
	if (String(workspace.ownerId) !== String(userId)) {
		return res.status(403).json({ success: false, message: 'Only the workspace owner can update workspace settings.' });
	}

	const { name, description, brandColor, allowUploads, allowComments, lockUploads, sections, pinnedFileIds, maxMembers, storageQuotaBytes, autoArchiveAfterDays, retentionDays } = req.body || {};
	if (name !== undefined) workspace.name = String(name).trim();
	if (description !== undefined) workspace.description = String(description);
	if (brandColor !== undefined) workspace.brandColor = String(brandColor);
	if (allowUploads !== undefined) workspace.allowUploads = Boolean(allowUploads);
	if (allowComments !== undefined) workspace.allowComments = Boolean(allowComments);
	if (lockUploads !== undefined) workspace.lockUploads = Boolean(lockUploads);
	if (Array.isArray(sections)) workspace.sections = sections.map((section, index) => ({
		sectionId: section.sectionId || `section-${index + 1}`,
		name: section.name || `Section ${index + 1}`,
		color: section.color || '#0ea5e9',
		orderIndex: Number.isFinite(Number(section.orderIndex)) ? Number(section.orderIndex) : index,
		isPinned: Boolean(section.isPinned),
	}));
	if (Array.isArray(pinnedFileIds)) workspace.pinnedFileIds = pinnedFileIds.map(String);
	if (maxMembers !== undefined) workspace.maxMembers = Number(maxMembers) || workspace.maxMembers;
	if (storageQuotaBytes !== undefined) workspace.storageQuotaBytes = Number(storageQuotaBytes) || workspace.storageQuotaBytes;
	if (autoArchiveAfterDays !== undefined) workspace.autoArchiveAfterDays = Number(autoArchiveAfterDays) || workspace.autoArchiveAfterDays;
	if (retentionDays !== undefined) workspace.retentionDays = Number(retentionDays) || workspace.retentionDays;
	workspace.lastActivityAt = new Date();
	await workspace.save();
	await logActivity({ workspaceId, actorId: userId, actionType: 'workspace.updated', payload: { name, description, brandColor } });
	broadcastWorkspaceUpdate(workspaceId, 'workspace.updated');
	return res.json({ success: true, workspace: await buildWorkspaceSummary(workspace) });
};

export const createInvite = async (req, res) => {
	const userId = req.user?.id;
	const { workspaceId } = req.params;
	const { roleOnJoin = 'viewer', expiresInDays = 7, maxUses = 0 } = req.body || {};
	const { workspace, role } = await assertWorkspaceWriteAccess(workspaceId, userId);
	if (!canManageRole(role) && role !== 'owner') {
		return res.status(403).json({ success: false, message: 'Only admins and owners can create invites.' });
	}
	const token = makeInviteToken();
	const invite = await WorkspaceInvite.create({
		workspaceId: workspace._id,
		token,
		createdBy: userId,
		roleOnJoin,
		maxUses: Number(maxUses) || 0,
		expiresAt: expiresInDays ? new Date(Date.now() + Number(expiresInDays) * 86400000) : null,
	});
	const inviteUrl = `${process.env.CLIENT_URL}/workspace/join/${invite.token}`;
	await Workspace.updateOne({ _id: workspace._id }, { $set: { inviteUrl, lastActivityAt: new Date() } });
	await logActivity({ workspaceId, actorId: userId, actionType: 'workspace.invite.created', entityType: 'invite', entityId: invite._id, payload: { roleOnJoin } });
	broadcastWorkspaceUpdate(workspaceId, 'workspace.invite.created');
	return res.status(201).json({ success: true, invite: { ...invite.toObject(), inviteUrl } });
};

export const joinWorkspaceByInvite = async (req, res) => {
	const userId = req.user?.id;
	if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });
	const { token } = req.params;
	const invite = await WorkspaceInvite.findOne({ token, revokedAt: null });
	if (!invite) return res.status(404).json({ success: false, message: 'Invite not found' });
	if (invite.expiresAt && invite.expiresAt < new Date()) {
		return res.status(410).json({ success: false, message: 'Invite expired' });
	}
	if (invite.maxUses > 0 && invite.usesCount >= invite.maxUses) {
		return res.status(410).json({ success: false, message: 'Invite limit reached' });
	}
	const workspace = await Workspace.findById(invite.workspaceId);
	if (!workspace || workspace.status === 'deleted') {
		return res.status(404).json({ success: false, message: 'Workspace unavailable' });
	}
	if (workspace.status !== 'active') {
		return res.status(409).json({ success: false, message: 'Archived workspaces are read-only.' });
	}
	const activeMembers = await WorkspaceMember.countDocuments({ workspaceId: workspace._id, leftAt: null });
	if (workspace.maxMembers > 0 && activeMembers >= workspace.maxMembers) {
		return res.status(409).json({ success: false, message: 'Workspace member limit reached.' });
	}
	await WorkspaceMember.findOneAndUpdate(
		{ workspaceId: workspace._id, userId },
		{
			$set: {
				role: invite.roleOnJoin,
				leftAt: null,
				lastSeenAt: new Date(),
				invitedBy: invite.createdBy,
			},
			$setOnInsert: { joinedAt: new Date() },
		},
		{ upsert: true, new: true }
	);
	invite.usesCount += 1;
	await invite.save();
	workspace.lastActivityAt = new Date();
	await workspace.save();
	await logActivity({ workspaceId: workspace._id, actorId: userId, actionType: 'workspace.joined', payload: { token } });
	broadcastWorkspaceUpdate(workspace._id, 'workspace.joined');
	const summary = await buildWorkspaceSummary(workspace);
	return res.json({ success: true, workspace: summary, inviteUrl: `${process.env.CLIENT_URL}/workspace/${workspace._id}` });
};

export const archiveWorkspace = async (req, res) => {
	const userId = req.user?.id;
	const { workspaceId } = req.params;
	const workspace = await Workspace.findById(workspaceId);
	if (!workspace) return res.status(404).json({ success: false, message: 'Workspace not found' });
	if (String(workspace.ownerId) !== String(userId)) return res.status(403).json({ success: false, message: 'Only the owner can archive the workspace.' });
	workspace.status = 'archived';
	workspace.archivedAt = new Date();
	workspace.deletionDueAt = new Date(Date.now() + (Number(workspace.retentionDays || 7) * 86400000));
	workspace.lockUploads = true;
	await workspace.save();
	await logActivity({ workspaceId, actorId: userId, actionType: 'workspace.archived' });
	broadcastWorkspaceUpdate(workspaceId, 'workspace.archived');
	return res.json({ success: true, workspace: await buildWorkspaceSummary(workspace) });
};

export const restoreWorkspace = async (req, res) => {
	const userId = req.user?.id;
	const { workspaceId } = req.params;
	const workspace = await Workspace.findById(workspaceId);
	if (!workspace) return res.status(404).json({ success: false, message: 'Workspace not found' });
	if (String(workspace.ownerId) !== String(userId)) return res.status(403).json({ success: false, message: 'Only the owner can restore the workspace.' });
	workspace.status = 'active';
	workspace.archivedAt = null;
	workspace.deletionDueAt = null;
	workspace.lockUploads = false;
	workspace.lastActivityAt = new Date();
	await workspace.save();
	await logActivity({ workspaceId, actorId: userId, actionType: 'workspace.restored' });
	broadcastWorkspaceUpdate(workspaceId, 'workspace.restored');
	return res.json({ success: true, workspace: await buildWorkspaceSummary(workspace) });
};

export const deleteWorkspace = async (req, res) => {
	const userId = req.user?.id;
	const { workspaceId } = req.params;
	const workspace = await Workspace.findById(workspaceId);
	if (!workspace || workspace.status === 'deleted') {
		return res.status(404).json({ success: false, message: 'Workspace not found' });
	}
	if (String(workspace.ownerId) !== String(userId)) {
		return res.status(403).json({ success: false, message: 'Only the workspace owner can delete the workspace.' });
	}

	const files = await File.find({ workspaceId: workspace._id }).select('fileId filePath userId uniqueId fileType').lean();
	for (const file of files) {
		try {
			await deleteOneFileAndCleanup({ file, redis, uploadDir: UPLOAD_DIR, updateUserSize: true });
		} catch (err) {
			logger.warn('Workspace file delete failed during workspace removal', { fileId: file.fileId, message: err.message });
		}
	}

	await Promise.all([
		WorkspaceComment.deleteMany({ workspaceId: workspace._id }),
		WorkspaceActivity.deleteMany({ workspaceId: workspace._id }),
		WorkspaceInvite.deleteMany({ workspaceId: workspace._id }),
		WorkspaceMember.updateMany({ workspaceId: workspace._id, leftAt: null }, { $set: { leftAt: new Date() } }),
	]);

	workspace.status = 'deleted';
	workspace.deletedAt = new Date();
	workspace.deletionDueAt = null;
	workspace.lockUploads = true;
	workspace.inviteUrl = '';
	await workspace.save();
	await logActivity({ workspaceId, actorId: userId, actionType: 'workspace.deleted' });
	broadcastWorkspaceUpdate(workspaceId, 'workspace.deleted');

	return res.json({ success: true, message: 'Workspace deleted successfully.' });
};

export const attachFileToWorkspace = async (req, res) => {
	const userId = req.user?.id;
	const { workspaceId, fileId } = req.params;
	const { sectionId = null, workspacePinned = false, workspaceReviewStatus = 'needs-review' } = req.body || {};
	const { workspace, role } = await assertWorkspaceWriteAccess(workspaceId, userId);
	if (workspace.status !== 'active') {
		return res.status(409).json({ success: false, message: 'Archived workspaces are read-only.' });
	}
	if (!canWriteRole(role)) {
		return res.status(403).json({ success: false, message: 'You do not have permission to attach files.' });
	}
	const file = await File.findOne({ fileId }).lean();
	if (!file) return res.status(404).json({ success: false, message: 'File not found' });
	const totalStorage = await File.aggregate([
		{ $match: { workspaceId: workspace._id } },
		{ $group: { _id: null, totalSize: { $sum: { $ifNull: ['$size', 0] } } } },
	]);
	const currentStorage = totalStorage?.[0]?.totalSize || 0;
	if (workspace.storageQuotaBytes > 0 && currentStorage + Number(file.size || 0) > workspace.storageQuotaBytes) {
		return res.status(413).json({ success: false, message: 'Workspace storage quota exceeded.' });
	}
	await File.updateOne(
		{ fileId },
		{
			$set: {
				workspaceId: workspace._id,
				workspaceSectionId: sectionId,
				workspacePinned: Boolean(workspacePinned),
				workspaceReviewStatus,
				workspaceOrderIndex: Date.now(),
				expiresAt: null,
				deleteAfterDownload: false,
				inactivityDays: null,
				maxAccesses: null,
			},
		}
	);
	workspace.lastActivityAt = new Date();
	if (workspacePinned && !workspace.pinnedFileIds.includes(fileId)) workspace.pinnedFileIds.push(fileId);
	await workspace.save();
	await logActivity({ workspaceId, actorId: userId, actionType: 'workspace.file.attached', entityType: 'file', entityId: fileId, payload: { sectionId, workspacePinned, workspaceReviewStatus } });
	broadcastWorkspaceUpdate(workspaceId, 'workspace.file.attached', { fileId });
	const attached = await File.findOne({ fileId }).lean();
	return res.status(201).json({ success: true, file: attached });
};

export const updateWorkspaceFile = async (req, res) => {
	const userId = req.user?.id;
	const { workspaceId, fileId } = req.params;
	const { workspace } = await assertWorkspaceWriteAccess(workspaceId, userId);
	if (workspace.status !== 'active') return res.status(409).json({ success: false, message: 'Archived workspaces are read-only.' });
	const updates = {};
	['workspacePinned', 'workspaceSectionId', 'workspaceReviewStatus', 'workspaceOrderIndex'].forEach((key) => {
		if (req.body?.[key] !== undefined) updates[key] = req.body[key];
	});
	if (Object.keys(updates).length === 0) return res.status(400).json({ success: false, message: 'No file updates provided.' });
	await File.updateOne({ fileId, workspaceId: workspace._id }, { $set: updates });
	if (updates.workspacePinned !== undefined) {
		const pinned = Boolean(updates.workspacePinned);
		workspace.pinnedFileIds = pinned
			? Array.from(new Set([...(workspace.pinnedFileIds || []), fileId]))
			: (workspace.pinnedFileIds || []).filter((id) => id !== fileId);
		await workspace.save();
	}
	await logActivity({ workspaceId, actorId: userId, actionType: 'workspace.file.updated', entityType: 'file', entityId: fileId, payload: updates });
	broadcastWorkspaceUpdate(workspaceId, 'workspace.file.updated', { fileId });
	return res.json({ success: true });
};

export const listWorkspaceFiles = async (req, res) => {
	const { workspaceId } = req.params;
	await assertWorkspaceReadAccess(workspaceId, req.user?.id);
	const files = await File.find({ workspaceId }).sort({ workspacePinned: -1, workspaceOrderIndex: 1, createdAt: -1 }).lean();
	return res.json({ success: true, files });
};

export const listWorkspaceComments = async (req, res) => {
	const { workspaceId } = req.params;
	const { fileId } = req.query || {};
	await assertWorkspaceReadAccess(workspaceId, req.user?.id);
	const query = { workspaceId };
	if (fileId) query.fileId = String(fileId);
	const comments = await WorkspaceComment.find(query).sort({ createdAt: 1 }).populate('authorId', 'name email profileImage').lean();
	return res.json({ success: true, comments });
};

export const createWorkspaceComment = async (req, res) => {
	const userId = req.user?.id;
	const { workspaceId } = req.params;
	const { workspace, role } = await assertWorkspaceWriteAccess(workspaceId, userId);
	if (workspace.status !== 'active') return res.status(409).json({ success: false, message: 'Archived workspaces are read-only.' });
	if (!canWriteRole(role)) return res.status(403).json({ success: false, message: 'You do not have permission to comment.' });
	const { fileId = null, fileVersionId = null, parentCommentId = null, body, annotation = { type: 'note', payload: {} }, mentions = [] } = req.body || {};
	if (!body || !String(body).trim()) return res.status(400).json({ success: false, message: 'Comment body is required.' });
	const comment = await WorkspaceComment.create({
		workspaceId,
		fileId,
		fileVersionId,
		parentCommentId,
		authorId: userId,
		body: String(body).trim(),
		annotation,
		mentions,
	});
	workspace.lastActivityAt = new Date();
	await workspace.save();
	await logActivity({ workspaceId, actorId: userId, actionType: 'workspace.comment.created', entityType: 'comment', entityId: comment._id, payload: { fileId, fileVersionId } });
	broadcastWorkspaceUpdate(workspaceId, 'workspace.comment.created');
	const populated = await WorkspaceComment.findById(comment._id).populate('authorId', 'name email profileImage').lean();
	return res.status(201).json({ success: true, comment: populated });
};

export const listWorkspaceInvites = async (req, res) => {
	const { workspaceId } = req.params;
	const { workspace } = await assertWorkspaceReadAccess(workspaceId, req.user?.id);
	if (String(workspace.ownerId) !== String(req.user?.id)) {
		return res.status(403).json({ success: false, message: 'Only the owner can list invites.' });
	}
	const invites = await WorkspaceInvite.find({ workspaceId }).sort({ createdAt: -1 }).lean();
	return res.json({ success: true, invites });
};

export const getWorkspaceInvitePreview = async (req, res) => {
	const { token } = req.params;
	const invite = await WorkspaceInvite.findOne({ token, revokedAt: null }).lean();
	if (!invite) return res.status(404).json({ success: false, message: 'Invite not found' });
	const workspace = await Workspace.findById(invite.workspaceId).lean();
	if (!workspace) return res.status(404).json({ success: false, message: 'Workspace not found' });
	return res.json({ success: true, invite: { ...invite, workspace } });
};

export const revokeInvite = async (req, res) => {
	const userId = req.user?.id;
	const { workspaceId, token } = req.params;
	const { workspace } = await assertWorkspaceReadAccess(workspaceId, userId);
	if (String(workspace.ownerId) !== String(userId)) {
		return res.status(403).json({ success: false, message: 'Only the owner can revoke invites.' });
	}
	await WorkspaceInvite.updateOne({ token, workspaceId }, { $set: { revokedAt: new Date() } });
	await logActivity({ workspaceId, actorId: userId, actionType: 'workspace.invite.revoked', entityType: 'invite', entityId: token });
	broadcastWorkspaceUpdate(workspaceId, 'workspace.invite.revoked');
	return res.json({ success: true });
};

export const removeWorkspaceMember = async (req, res) => {
	const userId = req.user?.id;
	const { workspaceId, memberId } = req.params;
	const { workspace } = await assertWorkspaceReadAccess(workspaceId, userId);
	if (String(workspace.ownerId) !== String(userId)) {
		return res.status(403).json({ success: false, message: 'Only the owner can remove members.' });
	}
	await WorkspaceMember.updateOne({ workspaceId, userId: memberId }, { $set: { leftAt: new Date() } });
	await logActivity({ workspaceId, actorId: userId, actionType: 'workspace.member.removed', entityType: 'member', entityId: memberId });
	broadcastWorkspaceUpdate(workspaceId, 'workspace.member.removed');
	return res.json({ success: true });
};

export const updateWorkspaceMemberRole = async (req, res) => {
	const userId = req.user?.id;
	const { workspaceId, memberId } = req.params;
	const { role, permissions } = req.body || {};
	const { workspace } = await assertWorkspaceReadAccess(workspaceId, userId);
	if (String(workspace.ownerId) !== String(userId)) {
		return res.status(403).json({ success: false, message: 'Only the owner can change roles.' });
	}
	await WorkspaceMember.updateOne({ workspaceId, userId: memberId, leftAt: null }, { $set: { role, permissions } });
	await logActivity({ workspaceId, actorId: userId, actionType: 'workspace.member.updated', entityType: 'member', entityId: memberId, payload: { role } });
	broadcastWorkspaceUpdate(workspaceId, 'workspace.member.updated');
	return res.json({ success: true });
};
