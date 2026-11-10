import AdminActivity from '../models/adminActivity.model.js';
import logger from './winston.utils.js';

const recentActivities = new Map();
const DEDUPE_WINDOW_MS = 10000;
const MAX_RECENT_ACTIVITIES = 2000;

export async function recordAdminActivity(activity, actorKey = '') {
    const key = JSON.stringify([activity.type, activity.userId || actorKey, activity.resourceId, activity.provider, activity.features]);
    const now = Date.now();
    if (now - (recentActivities.get(key) || 0) < DEDUPE_WINDOW_MS) return;
    if (recentActivities.size >= MAX_RECENT_ACTIVITIES) recentActivities.delete(recentActivities.keys().next().value);
    recentActivities.set(key, now);
    try {
        await AdminActivity.create(activity);
    } catch (error) {
        recentActivities.delete(key);
        // Notifications must never prevent a download or checkout.
        logger.error('Unable to record admin activity', { message: error.message });
    }
}

export function trackDownloadAttempt(req, res, next) {
    void recordAdminActivity({
        type: 'download_attempt',
        userId: req.user?.id || null,
        resourceId: String(req.params.fileId || req.params.id || req.params.folderId || '').slice(0, 200),
    }, `${req.ip || ''}:${req.headers?.['user-agent'] || ''}`);
    next();
}

export function trackPremiumService(feature) {
    return (req, res, next) => {
        res.once('finish', () => {
            if (res.statusCode < 200 || res.statusCode >= 300) return;
            void recordAdminActivity({
                type: 'premium_service_used', userId: req.user?.id || null,
                resourceId: String(req.params.id || req.params.workspaceId || '').slice(0, 200),
                features: [feature],
            });
        });
        next();
    };
}
