import mongoose from 'mongoose';

const updateSchema = new mongoose.Schema({
	version: { type: String, required: true },
	title: { type: String, required: true },
	description: { type: String, default: '' },
	badge: { type: String, enum: ['Update', 'Fix', 'New', 'Info'], default: 'Update' },
	ctaLabel: { type: String, default: '' },
	ctaHref: { type: String, default: '' },
	highlights: [{ type: String }],
	published: { type: Boolean, default: true },
	createdAt: { type: Date, default: Date.now },
	updatedAt: { type: Date, default: Date.now },
}, { timestamps: true });

updateSchema.index({ createdAt: -1 });

const Update = mongoose.model('Update', updateSchema);

export default Update;
