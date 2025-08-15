import mongoose from 'mongoose';

const cookieConsentSchema = new mongoose.Schema({
	userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
	// hashed IP or session id for anonymous visitors
	visitorId: { type: String, index: true },
	preferences: {
		// categoryName => accepted boolean
		type: Map,
		of: { type: Boolean },
		default: {}
	},
	acceptedAt: { type: Date },
	lastUpdatedAt: { type: Date },
	version: { type: String, default: '' },
	withdrawn: { type: Boolean, default: false },
	userAgent: { type: String },
	ipHash: { type: String, index: true },
},{ timestamps: true });

cookieConsentSchema.index({ userId: 1, version: 1 });
cookieConsentSchema.index({ visitorId: 1, version: 1 });

export default mongoose.model('CookieConsent', cookieConsentSchema);
