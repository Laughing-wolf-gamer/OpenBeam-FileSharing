import mongoose from 'mongoose';

const cookieAnalyticsEventSchema = new mongoose.Schema({
	ts: { type: Date, default: Date.now, index: true },
	sessionId: { type: String, index: true },
	userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
	visitorId: { type: String, index: true },
	ipHash: { type: String, index: true },
	userAgent: { type: String },
	path: { type: String, index: true },
	referrer: { type: String },
	event: { type: String, index: true }, // e.g. 'pageview','click','consent-change'
	meta: { type: mongoose.Schema.Types.Mixed },
	consentCategoriesAccepted: { type: [String], index: true },
	consentVersion: { type: String },
},{ timestamps: true });

cookieAnalyticsEventSchema.index({ sessionId:1, ts: -1 });
cookieAnalyticsEventSchema.index({ event:1, ts:-1 });
cookieAnalyticsEventSchema.index({ path:1, ts:-1 });

const CookieAnalyticsEvent = mongoose.model('CookieAnalyticsEvent', cookieAnalyticsEventSchema);

export default CookieAnalyticsEvent;
