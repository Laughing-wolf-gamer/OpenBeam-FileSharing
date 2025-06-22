// uploadManager.js
export class UploadManager {
	constructor(file, socket, roomId, onProgress, onComplete) {
		this.file = file;
		this.socket = socket;
		this.roomId = roomId;
		this.fileId = `${file.name}-${Date.now()}`;
		this.chunkSize = 64 * 1024; // 64KB
		this.offset = 0;
		this.reader = new FileReader();
		this.paused = false;
		this.onProgress = onProgress;
		this.onComplete = onComplete;
		this.aborted = false;
	}

	start() {
		this.sendMeta();
		this.readNextChunk();
	}

	pause() {
		this.paused = true;
	}

	resume() {
		if (!this.paused) return;
		this.paused = false;
		this.readNextChunk();
	}

	cancel() {
		this.aborted = true;
		this.paused = true;
	}

	sendMeta() {
		this.socket.emit('file-meta', {
			roomId: this.roomId,
			fileId: this.fileId,
			name: this.file.name,
			size: this.file.size,
			type: this.file.type,
		});
	}

	readNextChunk() {
		if (this.aborted) return;

		if (this.paused) return;

		const slice = this.file.slice(this.offset, this.offset + this.chunkSize);
		this.reader.onload = () => {
			if (this.aborted) return;

			const chunk = this.reader.result;
			this.socket.emit('file-chunk', {
				roomId: this.roomId,
				fileId: this.fileId,
				chunk,
			});

			this.offset += this.chunkSize;
			const progress = Math.min((this.offset / this.file.size) * 100, 100);
			this.onProgress(progress);

			if (this.offset < this.file.size) {
				this.readNextChunk();
			} else {
				this.socket.emit('file-end', { roomId: this.roomId, fileId: this.fileId });
				this.onComplete();
			}
		};

		this.reader.readAsArrayBuffer(slice);
	}
}
