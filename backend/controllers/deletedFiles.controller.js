import FileUploadBackup from '../models/files.upload.backup.js';

export async function getDeletedFileHistory(req, res, next) {
    try {
        const page = Math.max(1, Math.min(10000, parseInt(req.query.page, 10) || 1));
        const filter = { userId: req.user.id, expiresAt: { $gt: new Date() } };
        const [items, total] = await Promise.all([
            FileUploadBackup.find(filter).select('fileId filename fileType size uploadedAt deletedAt createdAt downloadCount lastAccessAt expiresAt').sort({ createdAt: -1, _id: -1 }).skip((page - 1) * 20).limit(20).lean(),
            FileUploadBackup.countDocuments(filter),
        ]);
        res.set('Cache-Control', 'no-store').json({ items, total, page, limit: 20 });
    } catch (error) { next(error); }
}
