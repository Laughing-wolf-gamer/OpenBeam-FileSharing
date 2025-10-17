import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const FileMetaSchema = new Schema(
  {
    clientId: { type: String }, // local ID from FE
    name: { type: String, required: true },
    size: { type: Number, required: true, min: 0 },
    type: { type: String },
  },
  { _id: false }
);

const UploadAttemptSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true, sparse: true },
    guestEmail: { type: String, index: true, sparse: true },
    recipientEmails: { type: [String], default: [] },

    files: { type: [FileMetaSchema], default: [] },
    totalFiles: { type: Number, default: 0, min: 0 },
    totalBytes: { type: Number, default: 0, min: 0 },

    note: { type: String },
    zipMerged: { type: Boolean, default: false },

    status: {
      type: String,
      enum: ['started', 'success', 'failed', 'canceled'],
      default: 'started',
      index: true,
    },
    progress: { type: Number, default: 0, min: 0, max: 100 },

    shareIds: { type: [String], default: [] }, // share links produced
    errorMessage: { type: String },

    ipAddress: { type: String },
    userAgent: { type: String },

    startedAt: { type: Date, default: Date.now, index: true },
    endedAt: { type: Date },
  },
  { timestamps: true }
);

UploadAttemptSchema.index({ createdAt: -1 });
UploadAttemptSchema.index({ status: 1, createdAt: -1 });

const UploadAttempt = mongoose.models.UploadAttempt || model('UploadAttempt', UploadAttemptSchema);
export default UploadAttempt;