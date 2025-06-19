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

		/* socket.on('join-room', (data) => {
            console.log('User joined room:', data);
            const{roomId} = data;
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
        }); */
        
        socket.on('join-room', (data) => {
            console.log('User joined room:', data);
            const { roomId, name, isPasswordProtected,password, maxUsers, createdAt, expiresAt, isActive,createdBy } = data;

            // If the room does not exist, create it with metadata and user list
            if (!rooms[roomId]) {
                rooms[roomId] = {
                    meta: {
                        name,
                        isPasswordProtected,
                        password:isPasswordProtected ? password : null,
                        maxUsers,
                        createdAt,
                        expiresAt,
                        isActive,
                        createdBy,
                    },
                    users: [],
                };
            }

            // Add the user if not already in the list
            if (!rooms[roomId].users.includes(socket.id)) {
                rooms[roomId].users.push(socket.id);
            }

            socket.join(roomId);

            console.log('User joined room:', rooms[roomId].users);
            io.to(roomId).emit('room-users', rooms[roomId].users);
            io.to(roomId).emit('room-meta', rooms[roomId].meta); // Optional: send room metadata to clients

            // Send previously shared files
            const files = roomFiles[roomId];
            if (files) {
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
            }
        

            const filesArray = Object.entries(roomFiles[roomId] || {}).map(([id, fileData]) => ({
                id,
                ...fileData,
            }));
            console.log("filesArray", filesArray.length);
            socket.to(roomId).emit('file-all', { files: filesArray });
            io.emit('room-list', getRoomList());
        });
        socket.on('get-room-data',({roomId})=>{
            const data = rooms[roomId];
            if(data){
                socket.emit('room-data', {
                    ...data.meta,
                    usersCount: data.users.length
                });
            }
        })
		socket.on('leave-room', ({ roomId }) => {
            socket.leave(roomId);

            if (rooms[roomId]) {
                rooms[roomId].users = rooms[roomId].users.filter(id => id !== socket.id);
                io.to(roomId).emit('room-users', rooms[roomId].users);

                if (rooms[roomId].users.length <= 0) {
                    delete rooms[roomId];
                    delete roomFiles[roomId];
                    console.log(`🗑️ Room ${roomId} removed (empty after leave-room).`);
                }
            }

            socket.emit('leave-room', { roomId });
            io.emit('room-list', getRoomList());
            console.log('Total Room List:',getRoomList());
        });


		socket.on('file-meta', (meta) => {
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

            io.to(roomId).emit('file-meta', meta);
            const filesArray = Object.entries(roomFiles[roomId] || {}).map(([id, fileData]) => ({
                id,
                ...fileData,
            }));
            console.log("filesArray",filesArray.length)
            io.to(roomId).emit('file-all', { files:filesArray });
        });

        socket.on('file-chunk', ({ roomId, fileId, chunk }) => {
            if (roomFiles[roomId] && roomFiles[roomId][fileId]) {
                roomFiles[roomId][fileId].chunks.push(chunk);
            }
            io.to(roomId).emit('file-chunk', { roomId, fileId, chunk });
        });

        socket.on('file-end', ({ roomId, fileId }) => {
            io.to(roomId).emit('file-end', { fileId });
            const filesArray = Object.entries(roomFiles[roomId] || {}).map(([id, fileData]) => ({
                id,
                ...fileData,
            }));
            console.log("filesArray",filesArray.length)
            io.to(roomId).emit('file-all', { files:filesArray });
        });

		socket.on('disconnect', () => {
            for (const roomId in rooms) {
                rooms[roomId].users = rooms[roomId].users.filter(id => id !== socket.id);
                io.to(roomId).emit('room-users', rooms[roomId].users);

                if (rooms[roomId].users.length === 0) {
                    delete rooms[roomId];
                    delete roomFiles[roomId];
                    console.log(`Room ${roomId} is now empty. Cleaned up.`);
                }
                const filesArray = Object.entries(roomFiles[roomId] || {}).map(([id, fileData]) => ({
                    id,
                    ...fileData,
                }));
                console.log("filesArray",filesArray.length)
                io.to(roomId).emit('file-all', {filesArray});
                io.emit('room-list', getRoomList());
            }
            console.log("roomFiles",roomFiles)
            console.log('🔴 User disconnected:', socket.id);
            
        });
        const getRoomList = () => {
            return Object.entries(rooms).map(([roomId, roomData]) => ({
                roomId,
                ...roomData.meta,
                usersCount: roomData.users.length,
            }));
        };
        socket.on('room-list',()=>{
            io.emit('room-list', getRoomList());
        })
		console.log('Socket connected:', socket.id, getRoomList());
        io.emit('room-list', getRoomList());
	});
	httpServer.listen(SOCKET_PORT, () => {
		console.log(`📡 Socket.IO server running on port ${SOCKET_PORT}`);
	});
};
