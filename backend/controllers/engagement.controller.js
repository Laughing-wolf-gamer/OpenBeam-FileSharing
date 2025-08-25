import Engagement from '../models/engagement.model.js';

export const trackEngagement = async (req, res) => {
    const { visitorId, userId } = req.body;
    if (!visitorId) return res.status(400).json({ success: false, message: 'Missing visitorId' });

    let engagement = await Engagement.findOne({ visitorId });
    if (!engagement) {
        engagement = await Engagement.create({
            visitorId,
            userId: userId || null,
            firstVisit: new Date(),
            visitCount: 1,
            lastVisit: new Date()
        });
        res.status(200).json({ success: true, type: 'first-time', engagement });
    } else {
        engagement.visitCount += 1;
        engagement.lastVisit = new Date();
        if (userId) engagement.userId = userId;
        await engagement.save();
        res.status(200).json({ success: true, type: 'repeat', engagement });
    }
};