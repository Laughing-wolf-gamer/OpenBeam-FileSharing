
import FileUploadBackup from "../../models/files.upload.backup.js";
import logger from "../../lib/winston.utils.js";


export const getFilesBackup = async (req, res) => {
	const page = Math.max(1, parseInt(req.query.page, 10) || 1);
	const limit = Math.max(1, Math.min(100, parseInt(req.query.limit, 10) || 20));
	const rawKeyword = String(req.query.keyWord || '').slice(0, 200);
	const keyWord = Array.from(rawKeyword).map(char => '\\^$.*+?()[]{}|'.includes(char) ? '\\' + char : char).join('');
	const skip = (page - 1) * limit;

	const filter = keyWord.trim()
			? {
				$or: [
					{ filename: { $regex: keyWord, $options: "i" } },
					{
						$expr: {
							$regexMatch: {
								input: { $toString: "$size" },
								regex: keyWord,
								options: "i",
							},
						},
					},
				],
			}
		: {};
	const backups = await FileUploadBackup.find(filter)
		.sort({ createdAt: -1 })
		.skip(skip)
		.limit(Number(limit))
		.populate("userId", "email name")
		.select("fileId filename fileType size note uploadedBy userId createdAt uploadedAt deletedAt downloadCount lastAccessAt expiresAt")
		.lean();
	const total = await FileUploadBackup.countDocuments(filter);
	return res.status(200).json({ success: true, data: backups, total });
};

const backupFilesBeforeDelete = async (files) => {
	if (!files) return;
	const arr = Array.isArray(files) ? files : [files];
	const backups = arr.map((f) => ({
		fileId: f.fileId,
		filename: f.filename,
		fileType: f.fileType,
		size: f.size,
		note: f.note,
		uploadedBy: f.uploadedBy,
		userId: f.userId,
		createdAt: f.createdAt,
	}));
	try {
		await FileUploadBackup.insertMany(backups, { ordered: false });
	} catch (err) {
		logger.warn(`[FILE][BACKUP] Failed creating delete backup: ${err.message}`);
	}
};

export const deleteFilesBackup = async (req, res) => {
	const { fileIds } = req.body;
	if (!Array.isArray(fileIds) || fileIds.length === 0) {
		return res.status(400).json({ success: false, message: "fileIds must be a non-empty array" });
	}
	const deleted = await FileUploadBackup.deleteMany({ fileId: { $in: fileIds } });
	return res.status(200).json({ success: true, deletedCount: deleted.deletedCount });
};
