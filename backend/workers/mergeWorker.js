import { Worker } from 'bullmq';
import redis from '../lib/connectRed.js';
import logger from '../lib/winston.utils.js';
import fs from 'fs';
import path from 'path';

const mergeWorker = new Worker('merge', async job => {
	const { fileId, meta } = job.data;
	const lockKey = `merge:lock:${fileId}`;
	const acquired = await redis.set(lockKey, 1, 'NX', 'EX', 600);
	if (!acquired) throw new Error('Merge already in progress');

	try {
		// Merge logic: read chunk files, concatenate, save final file
		// Update DB, cleanup Redis keys
		await redis.del(`upload:${fileId}:chunks`, `upload:${fileId}:meta`, lockKey);
	} finally {
		await redis.del(lockKey);
	}
}, { connection: redis.options });

mergeWorker.on('completed', job => {
  	logger.info(`Merge completed for fileId: ${job.data.fileId}`);
});