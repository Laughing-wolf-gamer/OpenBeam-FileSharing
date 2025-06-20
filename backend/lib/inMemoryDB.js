// inMemoryDb.js
const rooms = {};
const roomFiles = {};

const getRoom = (roomId) => rooms[roomId];
const getRoomList = () =>
	Object.entries(rooms).map(([roomId, room]) => ({
		roomId,
		...room.meta,
		usersCount: room.users.length,
	}));

const addMessageToRoom = (roomId, message) => {
	if (!rooms[roomId]) return;
	rooms[roomId].messages.push(message);
};
const getAllMessages = (roomId)=>{
	if (!rooms[roomId]) return;
	return rooms[roomId].messages
}

const createRoom = (roomId, meta) => {
	if (!rooms[roomId]) {
		rooms[roomId] = { meta, users: [] };
	}
};

const addUserToRoom = (roomId, socketId) => {
	if (!rooms[roomId]) return;
	if (!rooms[roomId].users.includes(socketId)) {
		rooms[roomId].users.push(socketId);
	}
};

const removeUserFromRoom = (roomId, socketId) => {
	if (!rooms[roomId]) return;
	rooms[roomId].users = rooms[roomId].users.filter(id => id !== socketId);
	if (rooms[roomId].users.length === 0) {
		delete rooms[roomId];
		delete roomFiles[roomId];
	}
};

const getUsersInRoom = (roomId) => (rooms[roomId]?.users || []);

const createFileMeta = (roomId, fileId, fileMeta) => {
	if (!roomFiles[roomId]) roomFiles[roomId] = {};
	roomFiles[roomId][fileId] = { ...fileMeta, chunks: [] };
};

const addFileChunk = (roomId, fileId, chunk) => {
	roomFiles[roomId]?.[fileId]?.chunks.push(chunk);
};

const getRoomFilesArray = (roomId) => {
	const seen = new Set();
	return Object.entries(roomFiles[roomId] || {})
		.map(([id, file]) => ({ id, ...file }))
		.filter(file => {
			if (seen.has(file.fileId)) return false;
			seen.add(file.fileId);
			return true;
		});
};

const getRoomFiles = (roomId) => roomFiles[roomId] || {};

export const inMemoryDB = {
	getRoom,
	getRoomList,
	createRoom,
	addUserToRoom,
	removeUserFromRoom,
	getUsersInRoom,
	createFileMeta,
	addFileChunk,
	getRoomFilesArray,
	getRoomFiles,
	getAllMessages,
	addMessageToRoom
};
