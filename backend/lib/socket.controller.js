import { Server } from 'socket.io';
import dotenv from 'dotenv';
import { InMemoryDB } from './inMemoryDB.js';
import logger from './winston.utils.js';
dotenv.config();


const db = new InMemoryDB();

export const initSocketServer = (httpServer, allowedOrigins) => {
	const io = new Server(httpServer, {
		cors: {
			origin: allowedOrigins,
			methods: ['GET', 'POST'],
			credentials: true,
		},
		transports: ['websocket', 'polling'],
	});

	io.on('connection', (socket) => {

		socket.on('join-room', (data) => {
			const {
				roomId, name, isPasswordProtected, password,
				maxUsers, createdAt, expiresAt, isActive, createdBy
			} = data;

			db.createRoom(roomId, {
				name,
				isPasswordProtected,
				password: isPasswordProtected ? password : null,
				maxUsers,
				createdAt,
				expiresAt,
				isActive,
				createdBy
			});

			db.addUserToRoom(roomId, socket.id);
			socket.join(roomId);

			io.to(roomId).emit('room-users', db.getUsersInRoom(roomId));
			io.to(roomId).emit('room-meta', db.getRoom(roomId).meta);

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

		// File transfer events — purely relay, no storage
		/* socket.on('file-meta', ({ roomId, fileId, ...meta }) => {
			io.to(roomId).emit('file-meta', { fileId, ...meta });
            console.log('File Chunk received:', { roomId, fileId,...meta });
		});

		socket.on('file-chunk', ({ roomId, fileId, chunk }, ack) => {
			io.to(roomId).emit('file-chunk', { fileId, chunk });
			ack?.();
		});

		socket.on('file-end', ({ roomId,platform, fileId }) => {
			io.to(roomId).emit('file-end', { fileId });
            console.log('File meta received:', { roomId,platform, fileId});
		}); */
        
		socket.on('file-meta', ({ roomId, fileId, ...meta }) => {
            // Notify other users (not the uploader) in the room
            io.to(roomId).emit('file-meta', { fileId, ...meta });
            logger.error(`📁 Meta received: ${JSON.stringify({ roomId, fileId, ...meta })}`);
        });

        socket.on('file-chunk', ({ roomId, fileId, chunk }, ack) => {
            // console.log('Chunk received:', { roomId, fileId, chunk });
            // Forward the chunk to others in the room
            io.to(roomId).emit(`file-chunk ${JSON.stringify({ fileId, chunk })}`);

            // Send ack back to sender
            if (typeof ack === 'function') {
                ack({ status: 'next' });
            }
        });

        socket.on('file-end', ({ roomId, platform, fileId }) => {
            io.to(roomId).emit('file-end', { fileId, platform });
            logger.info(`✅ File transfer complete: ${JSON.stringify({ roomId, platform, fileId })}`);
        });

		socket.on('room-list', () => {
			io.emit('room-list', db.getRoomList());
		});

		socket.on('verify-password', (data) => {
			const { roomId, password } = data;
			const room = db.getRoom(roomId)?.meta;
			logger.info(`DB Room: ${JSON.stringify({ ...room, roomId })} + Password: ${password}`);
			if (room) {
				if (room.isPasswordProtected) {
					if (room.password === password) {
						socket.emit('password-verified', { room: { ...room, roomId }, verified: true });
					} else {
						socket.emit('password-verified', { room: { ...room, roomId }, verified: false });
					}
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
			io.to(roomId).emit('all-chat', db.getAllMessages());
		});

		socket.on('disconnect', () => {
			const roomsList = db.getRoomList();
			roomsList.forEach(({ roomId }) => {
				db.removeUserFromRoom(roomId, socket.id);
				io.to(roomId).emit('room-users', db.getUsersInRoom(roomId));
				// Removed sendFilesList(roomId); no files replay
			});
			io.emit('room-list', db.getRoomList());
			logger.info(`🔴 User disconnected: ${socket.id}`);
		});

		logger.info(`🟢 User connected: ${socket.id} , ${db.getRoomList().length} rooms in DB`);
		io.emit('room-list', db.getRoomList());
	});
};
