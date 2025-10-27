import mongoose from 'mongoose';
import Engagement from '../models/engagement.model.js';
import logger from '../lib/winston.utils.js';

export const trackEngagement = async (req, res) => {
    // Prefer server-derived IP if not provided
    const ipFromReq =
        req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
        req.connection?.remoteAddress ||
        req.socket?.remoteAddress ||
        req.ip ||
        undefined;

    const {
        visitorId,
        userId,
        ipAddress,
        country,
        region,
        city,
        timezone,
        userAgent,
        device,
        lastPage,
        referrer,
        sessionDuration,
        pagesViewed,
        clicks,
        // optional: array of pages from FE
        pages
    } = req.body || {};

    if (!visitorId) {
        return res.status(400).json({ success: false, message: 'Missing visitorId' });
    }

    // Sanitizers
    const str = (v) => (typeof v === 'string' ? v.trim() : undefined);
    const toNonNegInt = (v) => {
        const n = Number(v);
        return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
    };
    const normalizeDevice = (d) => {
        const v = String(d || '').toLowerCase();
        if (v.includes('mobile') || v === 'mobile') return 'mobile';
        if (v.includes('tablet') || v === 'tablet') return 'tablet';
        if (v.includes('desktop') || v.includes('windows') || v.includes('mac')) return 'desktop';
        return 'other';
    };
    const isValidObjectId = (id) => mongoose.isValidObjectId(id);

    // Parse numbers
    const durationSec = toNonNegInt(sessionDuration);
    const pagesViewedInc = toNonNegInt(pagesViewed);
    const clicksInc = toNonNegInt(clicks);

    // Normalize strings
    const normCountry = str(country);
    const normRegion = str(region);
    const normCity = str(city);
    const normTz = str(timezone);
    const normUA = str(userAgent);
    const normRef = str(referrer) ?? '';
    const normLastPage = str(lastPage);
    const normDevice = normalizeDevice(device);

    // Pages array for this session
    let sessionPages = Array.isArray(pages)
        ? pages.map(str).filter(Boolean)
        : [];
    if (normLastPage && !sessionPages.includes(normLastPage)) {
        sessionPages.push(normLastPage);
    }

    const ip = str(ipAddress) || ipFromReq;

    const sessionData = {
        startedAt: new Date(),
        endedAt: durationSec ? new Date(Date.now() + durationSec * 1000) : null,
        duration: durationSec,
        pages: sessionPages,
        referrer: normRef,
        location: { ip, country: normCountry, city: normCity, region: normRegion, timezone: normTz },
        device: normDevice
    };

    try {
        // Was this visitor seen before?
        const existed = await Engagement.exists({ visitorId });

        // Build upsert update
        const update = {
            $set: {
                lastVisit: new Date(),
                ...(normCountry && { country: normCountry }),
                ...(normRegion && { region: normRegion }),
                ...(normCity && { city: normCity }),
                ...(normTz && { timezone: normTz }),
                ...(normUA && { userAgent: normUA }),
                ...(normDevice && { device: normDevice }),
                ...(ip && { ipAddress: ip }),
                ...(normRef && { referrer: normRef }),
                ...(normLastPage && { lastPage: normLastPage }),
                ...(userId && isValidObjectId(userId) && { userId })
            },
            $inc: {
                visitCount: 1,
                pagesViewed: pagesViewedInc,
                clicks: clicksInc,
                sessionDuration: durationSec
            },
            $push: { sessions: sessionData },
            $setOnInsert: {
                visitorId,
                firstVisit: new Date()
            }
        };

        const engagement = await Engagement.findOneAndUpdate(
            { visitorId },
            update,
            { new: true, upsert: true, setDefaultsOnInsert: true }
        );

        return res.status(200).json({
            success: true,
            type: existed ? 'repeat' : 'first-time',
            engagement
        });
    } catch (error) {
        logger.error('Error tracking engagement:', error);
        return res.status(500).json({ success: false, message: 'Server error', error: error?.message });
    }
};
