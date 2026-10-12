import mongoose from 'mongoose';

const toolCreditUsageSchema = new mongoose.Schema({
	userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
	tokenCost: { type: Number, required: true, min: 0 },
	freeTokensUsed: { type: Number, required: true, min: 1 },
	tools: { type: [String], required: true },
	uploadType: { type: String, enum: ['file', 'folder'], required: true },
}, { timestamps: true });

toolCreditUsageSchema.index({ createdAt: -1, userId: 1 });

const ToolCreditUsage = mongoose.model('ToolCreditUsage', toolCreditUsageSchema);

export default ToolCreditUsage;
