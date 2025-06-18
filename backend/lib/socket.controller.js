import { Server } from 'socket.io';
import dotenv from 'dotenv';
dotenv.config();

const SOCKET_PORT = process.env.SOCKET_PORT || 4000;
const rooms = {};
const roomFiles = {}; // Tracks shared files per room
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
            if (!rooms[roomId].includes(socket.id)) {
                rooms[roomId].push(socket.id);
            }

            console.log('User joined room:', roomId, socket.id);
            io.to(roomId).emit('room-users', rooms[roomId]);

            // Send previously shared files
            const files = roomFiles[roomId];
            if (files) {
                for (const fileId in files) {
                    const file = files[fileId];
                    // Send meta
                    socket.emit('file-meta', {
                        roomId,
                        fileId,
                        name: file.name,
                        size: file.size,
                        type: file.type,
                        senderName: file.senderName,
                    });

                    // Send chunks
                    for (const chunk of file.chunks) {
                        socket.emit('file-chunk', { roomId, fileId, chunk });
                    }

                    // Send end
                    socket.emit('file-end', { roomId, fileId });
                }
            }
            const filesArray = Object.entries(roomFiles[roomId] || {}).map(([id, fileData]) => ({
                id,
                ...fileData,
            }));
            console.log("filesArray",filesArray.length);
            socket.to(roomId).emit('file-all', { files:filesArray });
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
            const { roomId, fileId, name, size, type, senderName = 'Anonymous' } = meta;

            if (!roomFiles[roomId]) roomFiles[roomId] = {};
            roomFiles[roomId][fileId] = {
                fileId,
                name,
                size,
                type,
                senderName,
                chunks: [],
            };

            socket.to(roomId).emit('file-meta', meta);
            const filesArray = Object.entries(roomFiles[roomId] || {}).map(([id, fileData]) => ({
                id,
                ...fileData,
            }));
            console.log("filesArray",filesArray.length)
            socket.to(roomId).emit('file-all', { files:filesArray });
        });

        socket.on('file-chunk', ({ roomId, fileId, chunk }) => {
            if (roomFiles[roomId] && roomFiles[roomId][fileId]) {
                roomFiles[roomId][fileId].chunks.push(chunk);
            }
            socket.to(roomId).emit('file-chunk', { roomId, fileId, chunk });
        });

        socket.on('file-end', ({ roomId, fileId }) => {
            socket.to(roomId).emit('file-end', { fileId });
            const filesArray = Object.entries(roomFiles[roomId] || {}).map(([id, fileData]) => ({
                id,
                ...fileData,
            }));
            console.log("filesArray",filesArray.length)
            socket.to(roomId).emit('file-all', { files:filesArray });
        });

		socket.on('disconnect', () => {
            for (const roomId in rooms) {
                rooms[roomId] = rooms[roomId].filter(id => id !== socket.id);
                io.to(roomId).emit('room-users', rooms[roomId]);

                // Clean up if no one is left
                if (rooms[roomId].length === 0) {
                    delete rooms[roomId];
                    delete roomFiles[roomId];
                    console.log(`Room ${roomId} is now empty. Cleaned up.`);
                }
                const filesArray = Object.entries(roomFiles[roomId] || {}).map(([id, fileData]) => ({
                    id,
                    ...fileData,
                }));
                console.log("filesArray",filesArray.length)
                socket.to(roomId).emit('file-all', {filesArray});
            }
            console.log("roomFiles",roomFiles)
            console.log('🔴 User disconnected:', socket.id);
        });


		console.log('Socket connected:', socket.id, rooms);
	});

	httpServer.listen(SOCKET_PORT, () => {
		console.log(`📡 Socket.IO server running on port ${SOCKET_PORT}`);
	});
};
