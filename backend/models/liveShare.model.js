import mongoose from 'mongoose';

const liveShareSchema = new mongoose.Schema({
  roomId: { type: String, required: true, unique: true, index: true },
  name: { type: String, required: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  maxUsers: { type: Number, default: 0 },
  isPasswordProtected: { type: Boolean, default: false },
  expiresAt: { type: Date },
  joinedUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  sharedBetween: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  totalFilesShared: { type: Number, default: 0 },
  firstShareAt: { type: Date },
  lastShareAt: { type: Date },
  shareStarted: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

const LiveShare = mongoose.model('LiveShare', liveShareSchema);
export default LiveShare;
