import mongoose from 'mongoose';

const schema = new mongoose.Schema({
    type: { type: String, enum: ['download_attempt', 'token_checkout_started', 'subscription_checkout_started', 'premium_service_used', 'tool_used', 'workspace_activity'], required: true, index: true },
    features: [{ type: String, maxlength: 80 }],
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    resourceId: { type: String, maxlength: 200 },
    provider: { type: String, enum: ['stripe', 'dodo'] },
    readAt: { type: Date, default: null },
}, { timestamps: true });
schema.index({ createdAt: -1 });
schema.index({ type: 1, createdAt: -1, _id: -1 });
schema.index({ readAt: 1 });
export default mongoose.model('AdminActivity', schema);
