import cron from 'node-cron';
import File from '../models/File.model.js';
import Payment from '../models/payment.model.js';
import User from '../models/user.model.js';
import Workspace from '../models/workspace.model.js';
import redis from './connectRed.js';
import { sendEmail } from './email.controller.js';
import logger from './winston.utils.js';
import { isAdminRole } from './subscriptionEntitlements.js';

const DAY_MS = 24 * 60 * 60 * 1000;

function subscriptionNote(owner, plan, pricingUrl) {
    if (owner.hasActiveSubscription || isAdminRole(owner.role)) return '';
    if (!plan) return `\n\nCompare subscription options: ${pricingUrl}`;

    const isStripe = String(process.env.PAYMENT_PROVIDER || '').toLowerCase() === 'stripe';
    const currency = String(process.env.DODO_CURRENCY || 'INR').toUpperCase();
    const price = isStripe ? '' : ` (${currency} ${plan.price}/month before regional pricing and taxes)`;
    return `\n\nThe lowest-priced monthly plan listed on OpenBeam is ${plan.name}${price}. See subscription options: ${pricingUrl}`;
}

async function sendReminder(upload, plan, origin) {
    const { _id, userId, fileId, filename, fileType, expiresAt, workspaceId } = upload;
    if (workspaceId && await Workspace.exists({ _id: workspaceId, status: 'active' })) return;

    const owner = await User.findById(userId).select('email role hasActiveSubscription').lean();
    if (!owner?.email) return;

    const isFolder = fileType === 'folder';
    const item = isFolder ? `folder upload (ID ${fileId})` : `file “${filename}”`;
    const actionUrl = new URL(isFolder ? '/folder-history' : `/files/${encodeURIComponent(fileId)}/settings`, origin);
    const action = isFolder
        ? 'Open Folder History to review the upload and save a copy before expiry.'
        : 'Open File Settings to extend the expiry date before the link stops working.';
    const pricingUrl = new URL('/pricing', origin);
    const text = `Your OpenBeam ${item} is due to expire on ${expiresAt.toUTCString()}.\n\n${action}\n${actionUrl}${subscriptionNote(owner, plan, pricingUrl)}`;

    const remainingMs = expiresAt.getTime() - Date.now();
    if (remainingMs <= 0) return;
    const key = `expiry-reminder:${userId}:${isFolder ? 'folder' : 'file'}:${isFolder ? fileId : _id}:${expiresAt.getTime()}`;
    const claimed = await redis.set(key, '1', 'PX', remainingMs + DAY_MS, 'NX');
    if (!claimed) return;

    let sent = false;
    try {
        const stillExpiring = await File.exists({ _id, userId, expiresAt });
        if (stillExpiring && expiresAt.getTime() > Date.now()) {
            sent = await sendEmail(owner.email, `Your OpenBeam ${isFolder ? 'folder' : 'file'} expires soon`, text);
        }
    } finally {
        if (!sent) await redis.del(key);
    }
}

async function sendExpiryReminders(origin) {
    const now = new Date();
    const plan = await Payment.findOne({
        visible: { $ne: false },
        priceType: { $ne: 'one-time' },
        billingPeriod: /^\s*(monthly|month|mo)\s*$/i,
        price: { $gt: 0 },
        priceId: /\S/,
    }).sort({ price: 1, order: 1 }).select('name price').lean();

    // Folder uploads store one File document per entry with a shared fileId.
    const uploads = File.aggregate([
        { $match: { userId: { $ne: null }, expiresAt: { $gt: now, $lte: new Date(now.getTime() + DAY_MS) } } },
        { $project: { userId: 1, fileId: 1, filename: 1, fileType: 1, expiresAt: 1, workspaceId: 1 } },
        { $sort: { expiresAt: 1, _id: 1 } },
        { $group: {
            _id: {
                owner: '$userId',
                folder: { $eq: ['$fileType', 'folder'] },
                upload: { $cond: [{ $eq: ['$fileType', 'folder'] }, '$fileId', '$_id'] },
            },
            upload: { $first: '$$ROOT' },
        } },
        { $replaceRoot: { newRoot: '$upload' } },
    ]).cursor();

    for await (const upload of uploads) {
        try {
            await sendReminder(upload, plan, origin);
        } catch (error) {
            logger.error(`[EXPIRY REMINDER] Upload ${upload._id}: ${error.message}`);
        }
    }
}

export function startExpiryReminders(clientUrl) {
    const client = URL.parse(clientUrl || '');
    if (!client || !['https:', 'http:'].includes(client.protocol)) {
        logger.warn('[EXPIRY REMINDER] A valid CLIENT_URL is required to send upload reminders');
        return;
    }
    const run = () => sendExpiryReminders(client.origin).catch(error => {
        logger.error(`[EXPIRY REMINDER] Scan failed: ${error.message}`);
    });
    cron.schedule('* * * * *', run, { noOverlap: true });
}
