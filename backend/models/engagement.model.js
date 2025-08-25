import mongoose from 'mongoose';

const EngagementSchema = new mongoose.Schema({
    visitorId: { type: String, required: true, unique: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    firstVisit: { type: Date, default: Date.now },
    lastVisit: { type: Date, default: Date.now },
    visitCount: { type: Number, default: 1 }
},{timestamps:true});

export default mongoose.model('Engagement', EngagementSchema);