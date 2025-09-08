import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const SessionSchema = new Schema(
    {
        startedAt: { type: Date, required: true, default: Date.now },
        endedAt: { type: Date, default: null },
        duration: { type: Number, default: 0, min: 0 }, // seconds
        pages: { type: [String], default: [] },
        referrer: { type: String, default: '' },
        location: {
            ip: { type: String },
            country: { type: String },
            city: { type: String },
            region: { type: String },
            timezone: { type: String }
        },
        device: {
            type: String,
            enum: ['desktop', 'mobile', 'tablet', 'other'],
            default: 'other'
        }
    },
    { _id: true, timestamps: false }
);

const EngagementSchema = new Schema(
    {
        visitorId: { type: String, required: true, unique: true, index: true, trim: true },
        userId: { type: Schema.Types.ObjectId, ref: 'User', index: true, sparse: true },

        ipAddress: { type: String },
        country: { type: String },
        region: { type: String },
        city: { type: String },
        timezone: { type: String },
        userAgent: { type: String },
        device: {
            type: String,
            enum: ['desktop', 'mobile', 'tablet', 'other'],
            default: 'other'
        },

        lastPage: { type: String },
        referrer: { type: String, default: '' },

        firstVisit: { type: Date, default: Date.now },
        lastVisit: { type: Date, default: Date.now },

        visitCount: { type: Number, default: 0, min: 0 },
        pagesViewed: { type: Number, default: 0, min: 0 },
        clicks: { type: Number, default: 0, min: 0 },
        sessionDuration: { type: Number, default: 0, min: 0 }, // total seconds

        sessions: { type: [SessionSchema], default: [] }
    },
    { timestamps: true }
);

// Helpful secondary indexes
EngagementSchema.index({ lastVisit: -1 });
EngagementSchema.index({ userId: 1, lastVisit: -1 }, { sparse: true });

const Engagement = mongoose.models.Engagement || model('Engagement', EngagementSchema);
export default Engagement;
