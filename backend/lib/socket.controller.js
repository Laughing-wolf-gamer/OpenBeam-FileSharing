import { Worker } from 'worker_threads';
import { Server } from 'socket.io';
import dotenv from 'dotenv';
import { inMemoryDB as db } from './inMemoryDB.js';

dotenv.config();
const workers = new Set();
export const initSocketServer = (httpServer, allowedOrigins) => {
	const io = new Server(httpServer, {
		cors: {
			origin: allowedOrigins,
			methods: ['GET', 'POST'],
			credentials: true,
		},
	});

	io.on('connection', (socket) => {
		console.log('🟢 User connected:', socket.id);

		// Start file worker thread
		const fileWorker = new Worker(new URL('./fileWorker.js', import.meta.url));
        workers.add(fileWorker);
		// Handle messages from the worker
		fileWorker.on('message', (msg) => {
			switch (msg.type) {
				case 'file-end':
					io.to(msg.roomId).emit('file-end', { roomId: msg.roomId, fileId: msg.fileId });
					console.log(`Worker completed file: ${msg.fileId} in room: ${msg.roomId}`);
					sendFilesList(msg.roomId);
					break;

				case 'chunk-saved':
					// Store chunk in main thread DB
                    // console.log(`Worker saved chunk for file: ${msg.fileId} in room: ${msg.roomId}`,msg.chunk);
					db.addFileChunk(msg.roomId, msg.fileId, msg.chunk);
                    io.to(msg.roomId).emit('file-chunk', { roomId: msg.roomId, fileId: msg.fileId, chunk: msg.chunk });
					break;

				// Add more cases if needed
			}
		});

		socket.on('join-room', async (data) => {
			const {
				roomId, name, isPasswordProtected, password,
				userId,
				maxUsers, createdAt, expiresAt, isActive, createdBy
			} = data;

			db.createRoom(roomId, {
				name,
				isPasswordProtected,
				password: isPasswordProtected ? password : null,
				joinedUsers: [userId],
				maxUsers,
				createdAt,
				expiresAt,
				isActive,
				createdBy
			});

			db.addUserToRoom(roomId, socket.id, userId);
			socket.join(roomId);

			io.to(roomId).emit('room-users', db.getUsersInRoom(roomId));
			io.to(roomId).emit('room-meta', db.getRoom(roomId).meta);

			// Send previously shared files with throttled chunks
			const files = db.getRoomFiles(roomId);
			for (const fileId in files) {
				const file = files[fileId];

				// Send file meta first
				socket.emit('file-meta', {
					roomId,
					fileId,
					name: file.name,
					size: file.size,
					type: file.type,
					senderName: file.senderName,
				});

				// Send file chunks with small delay to avoid flooding
				for (const chunk of file.chunks) {
					socket.emit('file-chunk', { roomId, fileId, chunk });
					await new Promise(r => setTimeout(r, 10)); // 10ms delay between chunks
				}

				// Send file-end event after all chunks
				socket.emit('file-end', { roomId, fileId });
			}

			sendFilesList(roomId);
			io.emit('room-list', db.getRoomList());
		});

		socket.on('file-meta', (meta) => {
			const { roomId, fileId } = meta;
			fileWorker.postMessage({ type: 'file-meta', roomId, fileId, meta });
			db.createFileMeta(roomId, fileId, meta);
			console.log("file-meta: ", meta);
			io.to(roomId).emit('file-meta', meta);
		});

		socket.on('file-chunk', ({ roomId, fileId, chunk }) => {
			fileWorker.postMessage({ type: 'file-chunk', roomId, fileId, chunk });
			// Don't add chunk here, wait for worker to confirm
			// io.to(roomId).emit('file-chunk', { roomId, fileId, chunk });
		});

		socket.on('file-end', ({ roomId, fileId }) => {
			fileWorker.postMessage({ type: 'file-end', roomId, fileId });
		});

		socket.on('file-cancel', ({ roomId, fileId }) => {
			fileWorker.postMessage({ type: 'file-cancel', roomId, fileId });
			io.to(roomId).emit('file-cancel', { roomId, fileId });
		});

		socket.on('leave-room', ({ roomId }) => {
			socket.leave(roomId);
			db.removeUserFromRoom(roomId, socket.id);
			io.to(roomId).emit('room-users', db.getUsersInRoom(roomId));
			socket.emit('leave-room', { roomId });
			io.emit('room-list', db.getRoomList());
		});

		socket.on('room-list', () => {
			io.emit('room-list', db.getRoomList());
		});

		socket.on('verify-password', (data) => {
			const { roomId, password } = data;
			const room = db.getRoom(roomId)?.meta;
			if (room) {
				if (room.isPasswordProtected) {
					socket.emit('password-verified', { room: { ...room, roomId }, verified: room.password === password });
				} else {
					socket.emit('password-verified', { room: { ...room, roomId }, verified: true });
				}
			} else {
				socket.emit('password-verified', { room: { roomId }, verified: false });
			}
		});

		socket.on('chat-message', ({ roomId, message }) => {
			db.addMessageToRoom(roomId, message);
			io.to(roomId).emit('chat-message', { roomId, message });
		});

		socket.on('all-messages', ({ roomId }) => {
			io.to(roomId).emit('all-chat', db.getAllMessages(roomId));
		});

		socket.on('disconnect', () => {
			const roomsList = db.getRoomList();
			roomsList.forEach(({ roomId }) => {
				db.removeUserFromRoom(roomId, socket.id);
				io.to(roomId).emit('room-users', db.getUsersInRoom(roomId));
				sendFilesList(roomId);
			});
			io.emit('room-list', db.getRoomList());
			console.log('🔴 User disconnected:', socket.id);
            fileWorker.terminate(); // terminate worker on disconnect (optional)
            workers.delete(fileWorker);
		});

		const sendFilesList = (roomId) => {
			const filesArray = db.getRoomFilesArray(roomId);
			console.log(`Sending files list for room: ${roomId}`, filesArray);
			io.to(roomId).emit('file-all', { filesArray });
		};

		console.log('Socket connected:', socket.id);
		io.emit('room-list', db.getRoomList());
	});
};
