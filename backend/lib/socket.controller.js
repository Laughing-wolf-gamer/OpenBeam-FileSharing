import { Server } from 'socket.io';
import dotenv from 'dotenv';
dotenv.config();

const SOCKET_PORT = process.env.SOCKET_PORT || 4000;
const rooms = {};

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

		socket.on('join-room', ({ roomId }) => {
			socket.join(roomId);
			if (!rooms[roomId]) rooms[roomId] = [];
			rooms[roomId].push(socket.id);
            console.log('User joined room:', roomId, socket.id,rooms);
			io.to(roomId).emit('room-users', rooms[roomId]);
		});

		socket.on('leave-room', ({ roomId }) => {
			socket.leaveAll();
			for (const rId in rooms) {
				rooms[rId] = rooms[rId].filter(id => id !== socket.id);
				io.to(rId).emit('room-users', rooms[rId]);
			}
			socket.emit('leave-room', { roomId });
			console.log('User left room:', roomId, socket.id);
		});

		socket.on('file-meta', (meta) => {
			console.log('📄 File metadata received:', meta);
			// Expecting: { roomId, fileId, name, size, type }
			socket.to(meta.roomId).emit('file-meta', meta);
		});

		socket.on('file-chunk', (data) => {
			// Expecting: { roomId, fileId, chunk }
			socket.to(data.roomId).emit('file-chunk', data);
		});

		socket.on('file-end', ({ roomId, fileId }) => {
			socket.to(roomId).emit('file-end', { fileId });
		});

		socket.on('disconnect', () => {
			for (const roomId in rooms) {
				rooms[roomId] = rooms[roomId].filter(id => id !== socket.id);
				io.to(roomId).emit('room-users', rooms[roomId]);
			}
			console.log('🔴 User disconnected:', socket.id);
		});

		console.log('Socket connected:', socket.id, rooms);
	});

	httpServer.listen(SOCKET_PORT, () => {
		console.log(`📡 Socket.IO server running on port ${SOCKET_PORT}`);
	});
};
