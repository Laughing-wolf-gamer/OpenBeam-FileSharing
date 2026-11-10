import express from 'express';
import { recordAdminActivity } from '../lib/adminActivity.js';
import { safe } from '../lib/utils/keepAlive.utils.js';
import { requireAuth } from '../middleware/authentication.Middleware.js';
import { requireEntitlement } from '../middleware/entitlement.middleware.js';
import { SUBSCRIPTION_FEATURES } from '../lib/subscriptionEntitlements.js';
import {
	archiveWorkspace,
	attachFileToWorkspace,
	createInvite,
	createWorkspace,
	createWorkspaceComment,
	deleteWorkspace,
	getWorkspaceById,
	getWorkspaceInvitePreview,
	joinWorkspaceByInvite,
	listMyWorkspaces,
	listWorkspaceComments,
	listWorkspaceFiles,
	listWorkspaceInvites,
	removeWorkspaceMember,
	restoreWorkspace,
	updateWorkspace,
	updateWorkspaceFile,
	updateWorkspaceMemberRole,
} from '../controllers/workspace.controller.js';

const router = express.Router();

router.use(requireAuth);
router.use((req, res, next) => {
    // Reads are frequent UI refreshes. Creation is already recorded by the entitlement middleware.
    if (req.method === 'GET' || (req.method === 'POST' && req.path === '/')) return next();
    // Register after route matching so identifiers and route templates are available.
    res.once('finish', () => {
        if (res.statusCode < 200 || res.statusCode >= 300 || !req.route) return;
        const action = `${req.method} ${req.route.path}`;
        // Do not store invite tokens or raw request URLs.
        void recordAdminActivity({ type: 'workspace_activity', userId: req.user.id, resourceId: req.params.workspaceId || '', features: [action] });
    });
    next();
});

router.get('/', safe(listMyWorkspaces));
router.post('/', requireEntitlement(SUBSCRIPTION_FEATURES.WORKSPACE_CREATE), safe(createWorkspace));
router.get('/invites/:token', safe(getWorkspaceInvitePreview));
router.post('/invites/:token/join', safe(joinWorkspaceByInvite));
router.get('/:workspaceId', safe(getWorkspaceById));
router.patch('/:workspaceId', safe(updateWorkspace));
router.delete('/:workspaceId', safe(deleteWorkspace));
router.post('/:workspaceId/archive', safe(archiveWorkspace));
router.post('/:workspaceId/restore', safe(restoreWorkspace));
router.get('/:workspaceId/files', safe(listWorkspaceFiles));
router.post('/:workspaceId/files/:fileId/attach', safe(attachFileToWorkspace));
router.patch('/:workspaceId/files/:fileId', safe(updateWorkspaceFile));
router.get('/:workspaceId/comments', safe(listWorkspaceComments));
router.post('/:workspaceId/comments', safe(createWorkspaceComment));
router.get('/:workspaceId/invites', safe(listWorkspaceInvites));
router.post('/:workspaceId/invites', safe(createInvite));
router.patch('/:workspaceId/members/:memberId', safe(updateWorkspaceMemberRole));
router.delete('/:workspaceId/members/:memberId', safe(removeWorkspaceMember));

export default router;
