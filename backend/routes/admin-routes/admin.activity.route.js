import { Router } from 'express';
import mongoose from 'mongoose';
import AdminActivity from '../../models/adminActivity.model.js';
import Workspace from '../../models/workspace.model.js';
import { protectAdminRoute } from '../../middleware/authentication.Middleware.js';

const router = Router();
// Hide old polling notifications and duplicate creation events without deleting history.
const visibleActivity = { $nor: [{ type: 'workspace_activity', features: /^GET / }, { type: 'workspace_activity', features: 'POST /' }] };
router.use(protectAdminRoute);
router.get('/workspace-summary', async (req, res, next) => {
    try {
        const evidenceFilter = { ...visibleActivity, $or: [{ type: 'workspace_activity' }, { type: 'premium_service_used', features: 'workspace.create' }] };
        const [total, owners, first, recent, recordedActions, recordedUsers] = await Promise.all([
            Workspace.countDocuments({}),
            Workspace.distinct('ownerId'),
            Workspace.findOne({}).sort({ createdAt: 1 }).select('createdAt').lean(),
            Workspace.find({}).sort({ lastActivityAt: -1 }).limit(10).populate('ownerId', 'name email').select('name ownerId status createdAt lastActivityAt').lean(),
            AdminActivity.countDocuments(evidenceFilter),
            AdminActivity.distinct('userId', { ...evidenceFilter, userId: { $ne: null } }),
        ]);
        res.json({ success: true, hasEvidenceOfUsage: total > 0 || recordedActions > 0, total, owners: owners.length, firstCreatedAt: first?.createdAt || null, recordedActions, recordedUsers: recordedUsers.length, recent });
    } catch (error) { next(error); }
});
router.get('/', async (req, res, next) => {
    try {
        const page = Math.max(1, Math.min(10000, parseInt(req.query.page, 10) || 1));
        const filter = { ...visibleActivity };
        if (['download_attempt', 'token_checkout_started', 'subscription_checkout_started', 'premium_service_used', 'tool_used', 'workspace_activity'].includes(req.query.type)) filter.type = req.query.type;
        const [items, total, unread] = await Promise.all([
            AdminActivity.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * 25).limit(25).populate('userId', 'name email').lean(),
            AdminActivity.countDocuments(filter),
            AdminActivity.countDocuments({ ...visibleActivity, readAt: null }),
        ]);
        res.json({ success: true, items, total, unread, page });
    } catch (error) { next(error); }
});
router.patch('/:id/read', async (req, res, next) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false });
        await AdminActivity.updateOne({ _id: req.params.id, readAt: null }, { $set: { readAt: new Date() } });
        res.json({ success: true });
    } catch (error) { next(error); }
});
export default router;
