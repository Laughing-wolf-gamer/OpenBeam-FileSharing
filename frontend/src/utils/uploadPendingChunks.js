const MAX_PARALLEL_CHUNKS = 3;

export async function uploadPendingChunks(totalChunks, uploadedChunks, uploadChunk) {
	let nextChunk = 0;
	let stopped = false;

	async function uploadNext() {
		try {
			while (!stopped && nextChunk < totalChunks) {
				const chunkNumber = nextChunk++;
				if (!uploadedChunks.has(chunkNumber)) await uploadChunk(chunkNumber);
			}
		} catch (error) {
			stopped = true;
			throw error;
		}
	}

	// Drain requests already in flight so their acknowledged chunks are available on retry.
	const workers = Array.from({ length: Math.min(MAX_PARALLEL_CHUNKS, totalChunks) }, uploadNext);
	const results = await Promise.allSettled(workers);
	const failed = results.find(result => result.status === 'rejected');
	if (failed) throw failed.reason;
}
