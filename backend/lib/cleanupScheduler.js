import { Worker } from 'worker_threads';
import path from 'path';

export function startCleanupScheduler(__dirname, logger) {
    const CLEANUP_INTERVAL_MS = Number(process.env.CLEANUP_INTERVAL_MS || 24 * 60 * 60 * 1000);
    const CLEANUP_RUN_ON_START = process.env.CLEANUP_RUN_ON_START !== 'false';
    let cleanupWorker;
    try {
        const workerPath = path.join(__dirname, 'lib', 'fileCleanupWorker.js');
        cleanupWorker = new Worker(workerPath);
        cleanupWorker.on('message', (m) => {
            if (m === 'done') logger.info('[CLEANUP] Completed.');
            else if (m === 'skipped') logger.info('[CLEANUP] Skipped (within 24h gate).');
            else logger.debug(`[CLEANUP] ${m}`);
        });
        cleanupWorker.on('error', (e) => logger.error('[CLEANUP] Worker error: ' + e.message));
        cleanupWorker.on('exit', (code) => {
            logger.warn('[CLEANUP] Worker exited with code ' + code);
        });
        const run = () => cleanupWorker.postMessage('runCleanup');
        if (CLEANUP_RUN_ON_START) run();
        setInterval(run, CLEANUP_INTERVAL_MS);
        logger.info(`[CLEANUP] Scheduled every ${Math.round(CLEANUP_INTERVAL_MS/3600000)}h.`);
    } catch (e) {
        logger.error('[CLEANUP] Failed to start scheduler: ' + e.message);
    }
}