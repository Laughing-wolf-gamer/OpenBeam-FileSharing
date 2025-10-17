import mongoose from 'mongoose';
import UploadAttempt from '../models/uploadAttempt.model.js';

const getIp = (req) =>
  req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
  req.connection?.remoteAddress ||
  req.socket?.remoteAddress ||
  req.ip ||
  undefined;

const normStr = (v) => (typeof v === 'string' ? v.trim() : undefined);
const toFiles = (arr) =>
  Array.isArray(arr)
    ? arr
        .map((f) => ({
          clientId: normStr(f?.id || f?.clientId),
          name: normStr(f?.name) || 'unknown',
          size: Number(f?.size) || 0,
          type: normStr(f?.type),
        }))
        .filter((f) => f.name && Number.isFinite(f.size))
    : [];

export const startAttempt = async (req, res) => {
  try {
    const {
      userId,
      guestEmail,
      recipientEmails,
      files,
      note,
      zipMerged,
      userAgent,
    } = req.body || {};

    const normFiles = toFiles(files);
    const attempt = await UploadAttempt.create({
      userId: mongoose.isValidObjectId(userId) ? userId : undefined,
      guestEmail: normStr(guestEmail),
      recipientEmails: Array.isArray(recipientEmails)
        ? recipientEmails.map(normStr).filter(Boolean)
        : [],
      files: normFiles,
      totalFiles: normFiles.length,
      totalBytes: normFiles.reduce((s, f) => s + (f.size || 0), 0),
      note: normStr(note),
      zipMerged: !!zipMerged,
      status: 'started',
      progress: 0,
      ipAddress: normStr(req.body?.ipAddress) || getIp(req),
      userAgent: normStr(userAgent) || normStr(req.headers['user-agent']),
    });

    return res.status(201).json({ success: true, attempt });
  } catch (e) {
    console.error('startAttempt error:', e);
    return res.status(500).json({ success: false, message: 'Server error', error: e?.message });
  }
};

export const updateProgress = async (req, res) => {
  try {
    const { id } = req.params;
    const pct = Math.max(0, Math.min(100, Number(req.body?.progress) || 0));
    const attempt = await UploadAttempt.findByIdAndUpdate(
      id,
      { $set: { progress: pct } },
      { new: true }
    );
    if (!attempt) return res.status(404).json({ success: false, message: 'Not found' });
    return res.status(200).json({ success: true, attempt });
  } catch (e) {
    console.error('updateProgress error:', e);
    return res.status(500).json({ success: false, message: 'Server error', error: e?.message });
  }
};

export const completeAttempt = async (req, res) => {
  try {
    const { id } = req.params;
    const shareIds = Array.isArray(req.body?.shareIds) ? req.body.shareIds.map(normStr).filter(Boolean) : [];
    const attempt = await UploadAttempt.findByIdAndUpdate(
      id,
      { $set: { status: 'success', endedAt: new Date(), progress: 100, shareIds } },
      { new: true }
    );
    if (!attempt) return res.status(404).json({ success: false, message: 'Not found' });
    return res.status(200).json({ success: true, attempt });
  } catch (e) {
    console.error('completeAttempt error:', e);
    return res.status(500).json({ success: false, message: 'Server error', error: e?.message });
  }
};

export const failAttempt = async (req, res) => {
  try {
    const { id } = req.params;
    const msg = normStr(req.body?.errorMessage) || 'Upload failed';
    const attempt = await UploadAttempt.findByIdAndUpdate(
      id,
      { $set: { status: 'failed', endedAt: new Date(), errorMessage: msg } },
      { new: true }
    );
    if (!attempt) return res.status(404).json({ success: false, message: 'Not found' });
    return res.status(200).json({ success: true, attempt });
  } catch (e) {
    console.error('failAttempt error:', e);
    return res.status(500).json({ success: false, message: 'Server error', error: e?.message });
  }
};

export const listAttempts = async (req, res) => {
  try {
    const { page = 1, limit = 20, userId, status } = req.query;
    const q = {};
    if (mongoose.isValidObjectId(userId)) q.userId = userId;
    if (status) q.status = status;

    const skip = (Math.max(1, Number(page)) - 1) * Math.max(1, Number(limit));
    const [items, total] = await Promise.all([
      UploadAttempt.find(q).sort({ createdAt: -1 }).skip(skip).limit(Math.max(1, Number(limit))),
      UploadAttempt.countDocuments(q),
    ]);

    return res.status(200).json({
      success: true,
      page: Number(page),
      limit: Number(limit),
      total,
      items,
    });
  } catch (e) {
    console.error('listAttempts error:', e);
    return res.status(500).json({ success: false, message: 'Server error', error: e?.message });
  }
};

export const getAttempt = async (req, res) => {
  try {
    const { id } = req.params;
    const attempt = await UploadAttempt.findById(id);
    if (!attempt) return res.status(404).json({ success: false, message: 'Not found' });
    return res.status(200).json({ success: true, attempt });
  } catch (e) {
    console.error('getAttempt error:', e);
    return res.status(500).json({ success: false, message: 'Server error', error: e?.message });
  }
};