import mongoose from 'mongoose';

const VisitorAttribution = mongoose.model('VisitorAttribution', new mongoose.Schema({
	_id: String,
	firstTouch: mongoose.Schema.Types.Mixed,
	lastTouch: mongoose.Schema.Types.Mixed,
	expiresAt: { type: Date, expires: 0 },
}, { versionKey: false }));

export default VisitorAttribution;
