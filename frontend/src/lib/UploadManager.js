import logger from "../config/logger.utils";

class UploadManager {
	constructor(file, chunkSize = 1024 * 1024) {
		this.file = file;
		this.chunkSize = chunkSize;
		this.fileId = this.generateFileId();
		this.chunkIndex = 0;
		this.paused = false;
	}

	generateFileId() {
		return `${this.file.name}-${Date.now()}`;
	}

	async uploadNextChunk() {
		if (this.paused) return;

		if (this.chunkIndex >= Math.ceil(this.file.size / this.chunkSize)) {
			logger.log("Upload complete!");
			return;
		}

		const chunkStart = this.chunkIndex * this.chunkSize;
		const chunk = this.file.slice(chunkStart, chunkStart + this.chunkSize);

		const formData = new FormData();
		formData.append('file', chunk);

		try {
			await fetch('/api/upload-chunk', {
				method: 'POST',
				headers: {
					'file-id': this.fileId,
					'chunk-number': this.chunkIndex,
				},
				body: chunk,
			});

			this.chunkIndex++;
			this.uploadNextChunk();
		} catch (err) {
			// Save to IndexedDB/queue if failed
			logger.warn('Failed chunk, will sync later:', this.chunkIndex);
			navigator.serviceWorker.ready.then(reg => {
				reg.sync.register('retry-upload');
			});
		}
	}

	pause() {
		this.paused = true;
	}

	resume() {
		if (!this.paused) return;
		this.paused = false;
		this.uploadNextChunk();
	}
}
