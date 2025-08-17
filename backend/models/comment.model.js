import mongoose from 'mongoose';

const commentSchema = new mongoose.Schema({
  blog: { type: mongoose.Schema.Types.ObjectId, ref: 'Blog', index: true, required: true },
  parent: { type: mongoose.Schema.Types.ObjectId, ref: 'Comment', index: true, default: null },
  authorName: { type: String, required: true, trim: true },
  authorAvatar: { type: String, trim: true },
  content: { type: String, required: true, trim: true, maxlength: 4000 },
  likes: { type: Number, default: 0 },
  repliesCount: { type: Number, default: 0 }
}, { timestamps: true });

commentSchema.index({ blog:1, parent:1, createdAt:-1 });

export const Comment = mongoose.model('Comment', commentSchema);