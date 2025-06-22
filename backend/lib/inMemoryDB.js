import LiveShareRoom from "../models/liveShareRoom.model.js";

const rooms = {};
const roomFiles = {};

// --- Room Management ---

const getRoom = (roomId) => rooms[roomId];

const getRoomList = () =>
	Object.entries(rooms).map(([roomId, room]) => ({
		roomId,
		...room.meta,
		usersCount: room.users.length,
	}));

const createRoom = async (roomId, meta) => {
	if (!rooms[roomId]) {
		rooms[roomId] = {
			meta: { ...meta },
			users: [],
			messages: [],
		};
		try {
			await LiveShareRoom.create({
				name: meta.name,
				roomId,
				isPasswordProtected: meta.isPasswordProtected,
				password: meta.password,
				maxUsers: meta.maxUsers,
				expiresAt: meta.expiresAt,
				isActive: meta.isActive,
				createdBy: meta.createdBy,
				joinedUsers: meta.joinedUsers || [],
			});
		} catch (error) {
			console.error(`Failed to create room ${roomId}:`, error);
		}
	}
};

const addUserToRoom = async (roomId, socketId, userId) => {
	const room = rooms[roomId];
	if (!room) return;

	if (!room.users.includes(socketId)) {
		room.users.push(socketId);
		if (!room.meta.joinedUsers.includes(userId)) {
			room.meta.joinedUsers.push(userId);
		}
	}

	try {
		const dbRoom = await LiveShareRoom.findOne({ roomId: room.meta.roomId });
		if (dbRoom) {
			dbRoom.maxUsers = room.meta.maxUsers;
			if (!dbRoom.joinedUsers.includes(userId)) {
				dbRoom.joinedUsers.push(userId);
			}
			await dbRoom.save();
		}
	} catch (error) {
		console.error(`Failed to update DB room ${roomId}:`, error);
	}
};

const removeUserFromRoom = async (roomId, socketId) => {
	const room = rooms[roomId];
	if (!room) return;

	room.users = room.users.filter(id => id !== socketId);

	if (room.users.length === 0) {
		delete rooms[roomId];
		delete roomFiles[roomId];
	}
};

const getUsersInRoom = (roomId) => rooms[roomId]?.users || [];

// --- Chat Messages ---

const addMessageToRoom = (roomId, message) => {
	if (!rooms[roomId]) return;
	rooms[roomId].messages.push(message);
};

const getAllMessages = (roomId) => {
	return rooms[roomId]?.messages || [];
};

// --- File Sharing ---

const createFileMeta = (roomId, fileId, fileMeta) => {
	if (!roomFiles[roomId]) {
		roomFiles[roomId] = {};
	}
	roomFiles[roomId][fileId] = { ...fileMeta, chunks: [] };
};

const addFileChunk = (roomId, fileId, chunk) => {
	if (roomFiles[roomId]?.[fileId]) {
		roomFiles[roomId][fileId].chunks.push(chunk);
	}
};

const deleteChunkData = (roomId,fileId) => {
	if (roomFiles[roomId]?.[fileId]) {
		delete roomFiles[roomId][fileId];
	}
}

const getRoomFiles = (roomId) => roomFiles[roomId] || {};

const getRoomFilesArray = (roomId) => {
	const files = roomFiles[roomId] || {};
	const seen = new Set();

	return Object.entries(files)
		.map(([id, file]) => ({ id, ...file }))
		.filter(file => {
			if (seen.has(file.fileId)) return false;
			seen.add(file.fileId);
			return true;
		});
};

// --- Exported API ---

export const inMemoryDB = {
	getRoom,
	getRoomList,
	createRoom,
	addUserToRoom,
	removeUserFromRoom,
	getUsersInRoom,
	addMessageToRoom,
	getAllMessages,
	createFileMeta,
	addFileChunk,
	getRoomFiles,
	getRoomFilesArray,
	deleteChunkData,
};
