import { Worker } from 'bullmq';
import redis from '../lib/connectRed.js';
import { sendEmail } from '../lib/email.controller.js';
import logger from '../lib/winston.utils.js';

const emailWorker = new Worker('email', async job => {
	const { to, subject, text, html, options } = job.data;
	await sendEmail(to, subject, text, html, options);
}, { connection: redis.options });

emailWorker.on('failed', (job, err) => {
	// Log or handle failed email jobs
	logger.error('Email job failed:', job.id, err);
});