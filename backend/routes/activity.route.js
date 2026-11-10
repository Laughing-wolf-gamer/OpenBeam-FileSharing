import { Router } from 'express';
import { parseUserFromToken } from '../middleware/authentication.Middleware.js';
import { createLimiter } from '../lib/other.utils.js';
import { recordAdminActivity } from '../lib/adminActivity.js';

export const TOOL_IDS = new Set(['compress', 'convert', 'blur', 'crop', 'resize', 'image-pdf', 'gif', 'frame', 'trim-video', 'merge-pdf', 'split-pdf', 'compress-pdf', 'file-preview', 'metadata']);
const router = Router();
router.post('/tool', createLimiter({ windowMs: 60000, max: 30, message: 'Too many activity requests.' }), parseUserFromToken, async (req, res) => {
    if (!TOOL_IDS.has(req.body?.tool)) return res.status(400).json({ success: false, message: 'Unknown tool' });
    void recordAdminActivity({ type: 'tool_used', userId: req.user?.id || null, features: [req.body.tool] }, `${req.ip || ''}:${req.headers?.['user-agent'] || ''}`);
    res.status(202).json({ success: true });
});
export default router;
