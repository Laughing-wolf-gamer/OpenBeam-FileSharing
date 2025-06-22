import { Worker } from 'worker_threads';
import { Server } from 'socket.io';
import dotenv from 'dotenv';
import {inMemoryDB as db} from './inMemoryDB.js'
dotenv.config();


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

		// Listen for worker messages
		fileWorker.on('message', (msg) => {
			if (msg.type === 'file-end') {
				const { roomId, fileId } = msg;
				io.to(roomId).emit('file-end', { roomId, fileId });
				console.log(`Worker completed file: ${fileId} in room: ${roomId}`);
			}
		});
		socket.on('join-room', (data) => {
			const {
				roomId, name, isPasswordProtected, password,
				userId,
				maxUsers, createdAt, expiresAt, isActive, createdBy
			} = data;

			db.createRoom(roomId, {
				name,
				isPasswordProtected,
				password: isPasswordProtected ? password : null,
				joinedUsers:[userId],
				maxUsers,
				createdAt,
				expiresAt,
				isActive,
				createdBy
			});

			db.addUserToRoom(roomId, socket.id,userId);
			socket.join(roomId);

			io.to(roomId).emit('room-users', db.getUsersInRoom(roomId));
			io.to(roomId).emit('room-meta', db.getRoom(roomId).meta);

			// Send previously shared files
			const files = db.getRoomFiles(roomId);
			for (const fileId in files) {
				const file = files[fileId];
				socket.emit('file-meta', {
					roomId,
					fileId,
					name: file.name,
					size: file.size,
					type: file.type,
					senderName: file.senderName,
				});
				for (const chunk of file.chunks) {
					socket.emit('file-chunk', { roomId, fileId, chunk });
				}
				socket.emit('file-end', { roomId, fileId });
			}

			sendFilesList(roomId);
			io.emit('room-list', db.getRoomList());
		});

		socket.on('get-room-data', ({ roomId }) => {
			const room = db.getRoom(roomId);
			if (room) {
				socket.emit('room-data', {
					...room.meta,
					usersCount: room.users.length
				});
			}
		});

		socket.on('leave-room', ({ roomId }) => {
			socket.leave(roomId);
			db.removeUserFromRoom(roomId, socket.id);
			io.to(roomId).emit('room-users', db.getUsersInRoom(roomId));
			socket.emit('leave-room', { roomId });
			io.emit('room-list', db.getRoomList());
		});

		/* socket.on('file-meta', (meta) => {
			const { roomId, fileId, name, size, type, senderName = 'Anonymous' } = meta;
			console.log("file-meta: ",meta);
			db.createFileMeta(roomId, fileId, {
				fileId, name, size, type, senderName
			});
			io.to(roomId).emit('file-meta', meta);
			sendFilesList(roomId);
		});

		socket.on('file-chunk', ({ roomId, fileId, chunk }) => {
			db.addFileChunk(roomId, fileId, chunk);
			console.log("file-chunk: ",fileId,chunk);
			io.to(roomId).emit('file-chunk', { roomId, fileId, chunk });
		});

		socket.on('file-end', ({ roomId, fileId }) => {
			io.to(roomId).emit('file-end', { fileId });
			console.log("file-end: ",roomId);
			sendFilesList(roomId);
		});
		
		socket.on('file-cancel', ({ roomId, fileId }) => {
			console.log(`Upload cancelled for fileId: ${fileId} in room: ${roomId}`);
			db.deleteChunkData(roomId, fileId);
		}); */
		socket.on('file-meta', (meta) => {
			const { roomId, fileId } = meta;
			fileWorker.postMessage({ type: 'file-meta', roomId, fileId, meta });
			io.to(roomId).emit('file-meta', meta);
		});

		socket.on('file-chunk', ({ roomId, fileId, chunk }) => {
			fileWorker.postMessage({ type: 'file-chunk', roomId, fileId, chunk });
			io.to(roomId).emit('file-chunk', { roomId, fileId, chunk });
		});

		socket.on('file-end', ({ roomId, fileId }) => {
			fileWorker.postMessage({ type: 'file-end', roomId, fileId });
			// Worker will notify main thread when finished
		});

		socket.on('file-cancel', ({ roomId, fileId }) => {
			fileWorker.postMessage({ type: 'file-cancel', roomId, fileId });
			io.to(roomId).emit('file-cancel', { roomId, fileId });
		});

		socket.on('room-list', () => {
			io.emit('room-list', db.getRoomList());
		});
		socket.on('verify-password',(data)=>{
			const {roomId,password} = data;
			const room = db.getRoom(roomId)?.meta;
			console.log("DB Room: ",{...room,roomId},password);
			if(room){
				if(room.isPasswordProtected){
					if(room.password === password){
						socket.emit('password-verified',{room:{...room,roomId},verified:true});
					}else{
						socket.emit('password-verified',{room:{...room,roomId},verified:false});
					}
				}else{
					socket.emit('password-verified',{room:{...room,roomId},verified:true});
				}
			}else{
				socket.emit('password-verified',{room:{roomId},verified:false});
			}
		})
		socket.on('chat-message', ({roomId, message}) => {
			db.addMessageToRoom(roomId, message);
			io.to(roomId).emit('chat-message', { roomId, message });
		})
		socket.on('all-messages', ({roomId}) => {
			io.to(roomId).emit('all-chat', db.getAllMessages());
		})

		socket.on('disconnect', () => {
			const roomsList = db.getRoomList();
			roomsList.forEach(({ roomId }) => {
				db.removeUserFromRoom(roomId, socket.id);
				io.to(roomId).emit('room-users', db.getUsersInRoom(roomId));
				sendFilesList(roomId);
			});
			io.emit('room-list', db.getRoomList());
			console.log('🔴 User disconnected:', socket.id);
		});

		const sendFilesList = (roomId) => {
			const filesArray = db.getRoomFilesArray(roomId);
			io.to(roomId).emit('file-all', { filesArray });
		};

		console.log('Socket connected:', socket.id);
		io.emit('room-list', db.getRoomList());
	});
};