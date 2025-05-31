import cron from 'node-cron';
import fsExtra from 'fs-extra';
import File from '../models/File.model.js';
import User from '../models/user.model.js';

const { remove } = fsExtra;

// Run every hour (you can change to every minute: '*/1 * * * *')
cron.schedule('*/1 * * * *', async () => {
	console.log('[CRON] Checking for expired files...');
	
	const now = new Date();

	// Find expired files
	const expiredFiles = await File.find({
		expiresAt: { $lte: now },
	});

	for (const file of expiredFiles) {
		try {
			// Delete physical file
			if (file.filePath) {
				await remove(file.filePath);
				console.log(`[DELETED] File: ${file.filename}`);
			}
			if(file.userId){
				const user = await User.findById(file.userId);
				if (user) {
					user.currentUploadedSize -= file.size;
					if(user.currentUploadedSize < 0) user.currentUploadedSize = 0;
					await user.save();
				}
			}

			// Delete DB record
			await File.deleteOne({ _id: file._id });
		} catch (err) {
			console.error(`[ERROR] Failed to delete ${file.filename}:`, err);
		}
	}
});
