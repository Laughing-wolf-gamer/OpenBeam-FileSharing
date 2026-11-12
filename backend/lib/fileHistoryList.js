import mongoose from 'mongoose';

export function fileHistoryPipeline({ userId, filter, sort, page, limit, now = new Date() }) {
    const owner = new mongoose.Types.ObjectId(userId);
    return [
        { $match: { userId: owner, fileType: { $ne: 'folder' }, dropzoneFile: { $ne: true } } },
        { $set: { isArchived: false, status: { $cond: [{ $and: [{ $ne: [{ $ifNull: ['$expiresAt', null] }, null] }, { $lte: ['$expiresAt', now] }] }, 'expired', 'active'] } } },
        { $unionWith: { coll: 'files_upload_backup', pipeline: [
            { $match: { userId: owner, fileType: { $ne: 'folder' }, expiresAt: { $gt: now } } },
            { $project: { fileId: 1, filename: 1, fileType: 1, size: 1, downloadCount: 1, uploadedAt: 1, deletedAt: { $ifNull: ['$deletedAt', '$createdAt'] }, createdAt: { $ifNull: ['$uploadedAt', '$createdAt'] }, historyExpiresAt: '$expiresAt', expiresAt: '$originalExpiresAt', userId: 1, status: { $ifNull: ['$status', 'deleted'] }, isArchived: { $literal: true } } },
        ] } },
        { $sort: { isArchived: 1, deletedAt: -1, _id: -1 } },
        { $group: { _id: '$fileId', file: { $first: '$$ROOT' } } },
        { $replaceRoot: { newRoot: '$file' } },
        { $match: { ...filter, userId: owner } },
        { $project: { password: 0, encryptedKey: 0, encryptionIv: 0, iv: 0, filePath: 0 } },
        { $facet: { files: [{ $sort: { ...sort, _id: -1 } }, { $skip: (page - 1) * limit }, { $limit: limit }], count: [{ $count: 'total' }] } },
    ];
}
