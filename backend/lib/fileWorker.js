import { parentPort } from 'worker_threads';
import { inMemoryDB } from './inMemoryDB.js';
import logger from './winston.utils.js';

parentPort.on('message', (msg) => {
	const { type, roomId, fileId, meta, chunk } = msg;

	switch (type) {
		case 'file-meta':
			// Just acknowledge; main thread already stores meta
			break;

		case 'file-chunk':
			// Send chunk back to main thread for storage
			parentPort.postMessage({
				type: 'chunk-saved',
				roomId,
				fileId,
				chunk,
			});
			break;

		case 'file-end':
			// Notify main thread that file transfer is done
			parentPort.postMessage({ type: 'file-end', roomId, fileId });
			break;

		case 'file-cancel':
			// Optional: could notify main thread to delete chunks
			parentPort.postMessage({ type: 'file-cancel', roomId, fileId });
			break;

		default:
			logger.info('Unknown message type:' + type);
	}
});
