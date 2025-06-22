import { parentPort } from 'worker_threads';

const inMemoryDB = {
  rooms: {}
};

parentPort.on('message', (msg) => {
	const { type, roomId, fileId, chunk, meta } = msg;

	switch(type) {
		case 'file-meta':
		if (!inMemoryDB.rooms[roomId]) inMemoryDB.rooms[roomId] = {};
			inMemoryDB.rooms[roomId][fileId] = {
				meta,
				chunks: []
			};
		break;

		case 'file-chunk':
		if (inMemoryDB.rooms[roomId] && inMemoryDB.rooms[roomId][fileId]) {
			inMemoryDB.rooms[roomId][fileId].chunks.push(chunk);
		}
		break;

		case 'file-end':
			// Here you could assemble the file, verify integrity, etc.
			// For now, just notify main thread upload complete:
			parentPort.postMessage({ type: 'file-end', roomId, fileId });
		break;

		case 'file-cancel':
			if (inMemoryDB.rooms[roomId]) {
				delete inMemoryDB.rooms[roomId][fileId];
			}
		break;
	}
});
