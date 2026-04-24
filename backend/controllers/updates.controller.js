import Update from '../models/update.model.js';
import logger from '../lib/winston.utils.js';

// Create new update entry
export const createUpdate = async (req, res) => {
	try {
		const payload = req.body || {};
		const update = await Update.create(payload);
		return res.status(201).json({ success: true, data: update });
	} catch (err) {
		logger.error('createUpdate failed', { error: err.message });
		return res.status(500).json({ success: false, message: 'Failed to create update' });
	}
};

// Get list of updates (optionally only published)
export const getUpdates = async (req, res) => {
	try {
		const { published } = req.query;
		const filter = {};
		if (published === 'true') filter.published = true;

		const updates = await Update.find(filter).sort({ createdAt: -1 }).lean();
		return res.status(200).json({ success: true, data: updates });
	} catch (err) {
		logger.error('getUpdates failed', { error: err.message });
		return res.status(500).json({ success: false, message: 'Failed to fetch updates' });
	}
};

// Get single update by id
export const getUpdateById = async (req, res) => {
	try {
		const { id } = req.params;
		const update = await Update.findById(id).lean();
		if (!update) return res.status(404).json({ success: false, message: 'Update not found' });
		return res.status(200).json({ success: true, data: update });
	} catch (err) {
		logger.error('getUpdateById failed', { error: err.message });
		return res.status(500).json({ success: false, message: 'Failed to fetch update' });
	}
};

// Update existing entry
export const updateUpdate = async (req, res) => {
	try {
		const { id } = req.params;
		const payload = req.body || {};
		const update = await Update.findByIdAndUpdate(id, payload, { new: true });
		if (!update) return res.status(404).json({ success: false, message: 'Update not found' });
		return res.status(200).json({ success: true, data: update });
	} catch (err) {
		logger.error('updateUpdate failed', { error: err.message });
		return res.status(500).json({ success: false, message: 'Failed to update entry' });
	}
};

// Delete update
export const deleteUpdate = async (req, res) => {
	try {
		const { id } = req.params;
		const existing = await Update.findById(id);
		if (!existing) return res.status(404).json({ success: false, message: 'Update not found' });
		await Update.deleteOne({ _id: id });
		return res.status(200).json({ success: true, message: 'Update deleted' });
	} catch (err) {
		logger.error('deleteUpdate failed', { error: err.message });
		return res.status(500).json({ success: false, message: 'Failed to delete update' });
	}
};

// Get latest published update (for banner)
export const getLatestPublishedUpdate = async (req, res) => {
	try {
		const update = await Update.findOne({ published: true }).sort({ createdAt: -1 }).lean();
		if (!update) return res.status(200).json({ success: true, data: null });
		return res.status(200).json({ success: true, data: update });
	} catch (err) {
		logger.error('getLatestPublishedUpdate failed', { error: err.message });
		return res.status(500).json({ success: false, message: 'Failed to fetch latest update' });
	}
};
