import express from 'express';
import fs from 'fs';
import path from 'path';
import { protectAdminRoute } from '../../middleware/authentication.Middleware.js';
import logger, { logDir } from '../../lib/winston.utils.js';
const router = express.Router();

router.get('/', protectAdminRoute, (req, res) => {
	try {
		fs.readdir(logDir, (err, files) => {
			if (err) return res.status(500).json({ error: err.message });
			res.json(files.filter(f => f.endsWith('.log') || f.endsWith('.jsonl')));
		});
	} catch (error) {
		logger.error("Error listing log files:", error);
		res.status(500).json({ error: error.message });
	}
});

// Get log file content (tail last N lines)
router.get('/:filename', protectAdminRoute, (req, res) => {
	const filePath = path.join(logDir, req.params.filename);
	if (!filePath.startsWith(logDir)) return res.sendStatus(400);
	if (!fs.existsSync(filePath)) return res.sendStatus(404);
	const content = fs.readFileSync(filePath, 'utf8');
	res.type('text/plain').send(content);
});

// Delete a log file
router.delete('/:filename', protectAdminRoute, (req, res) => {
	const filePath = path.join(logDir, req.params.filename);
	if (!filePath.startsWith(logDir)) return res.sendStatus(400);
	if (!fs.existsSync(filePath)) return res.sendStatus(404);
	fs.unlinkSync(filePath);
	res.json({ success: true });
});

export default router;