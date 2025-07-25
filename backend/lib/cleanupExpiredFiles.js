// cleanupExpiredFiles.js

import cron from 'node-cron';
import { Worker } from 'worker_threads';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import dotenv from 'dotenv';

dotenv.config(); // Optional: Load environment variables

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// 🔍 Adjust path to your worker file
const workerPath = path.resolve(__dirname, './fileCleanupWorker.js');
const cronTimeOut = process.env.CRON_TIME || "*/2 * * * *";
// 🕒 Runs every 15 seconds (*/15 * * * * *)
cron.schedule(cronTimeOut, () => {
	const timestamp = new Date().toISOString();
	console.log(`[CRON] [${timestamp}] Triggering cleanup worker...`);

	const worker = new Worker(workerPath, { type: 'module' });

	// ⏱️ Optional: Timeout if worker hangs (30 seconds)
	const timeout = setTimeout(() => {
		console.warn('[CRON] Worker timed out — forcing termination...');
		worker.terminate();
	}, 30_000);

	worker.postMessage('runCleanup');

	worker.on('message', (msg) => {
		if (msg === 'done') {
			console.log('[CRON] Cleanup worker finished ✅');
		} else if (msg?.error) {
			console.error('[CRON] Cleanup worker error ❌:', msg.error);
		}
		clearTimeout(timeout);
		worker.terminate();
	});

	worker.on('error', (err) => {
		console.error('[CRON] Worker thread error ❗:', err);
		clearTimeout(timeout);
		worker.terminate();
	});

	worker.on('exit', (code) => {
		clearTimeout(timeout);
		if (code !== 0) {
			console.error(`[CRON] Worker exited with code ${code}`);
		}
	});
});
