import LiveShareRoom from "../models/liveShareRoom.model.js";

// In-memory stores
const rooms = {};
const roomFiles = {};
const MAX_MESSAGES = 100;
const MAX_CHUNKS_PER_FILE = 500;

// --- Utility ---
const now = () => new Date().getTime();

const cleanExpiredRooms = () => {
	for (const [roomId, room] of Object.entries(rooms)) {
		if (room.meta.expiresAt && new Date(room.meta.expiresAt).getTime() < now()) {
			delete rooms[roomId];
			delete roomFiles[roomId];
		}
	}
};

setInterval(cleanExpiredRooms, 5 * 60 * 1000); // Clean every 5 minutes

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
		const roomData = {
			meta: { ...meta },
			users: [],
			messages: [],
		};
		rooms[roomId] = roomData;

		/* try {
			await LiveShareRoom.create({
				roomId,
				name: meta.name,
				isPasswordProtected: meta.isPasswordProtected,
				password: meta.password,
				maxUsers: meta.maxUsers,
				expiresAt: meta.expiresAt,
				isActive: meta.isActive,
				createdBy: meta.createdBy,
				joinedUsers: meta.joinedUsers || [],
			});
		} catch (err) {
			console.error(`Error creating room in DB [${roomId}]:`, err.message);
		} */
	}
};

const addUserToRoom = async (roomId, socketId, userId) => {
	const room = rooms[roomId];
	if (!room) return;

	if (!room.users.includes(socketId)) room.users.push(socketId);
	if (!room.meta.joinedUsers.includes(userId)) room.meta.joinedUsers.push(userId);

	/* try {
		const dbRoom = await LiveShareRoom.findOne({ roomId });
		if (dbRoom) {
			if (!dbRoom.joinedUsers.includes(userId)) {
				dbRoom.joinedUsers.push(userId);
				await dbRoom.save();
			}
		}
	} catch (err) {
		console.error(`Error updating joined users for room ${roomId}:`, err.message);
	} */
};

const removeUserFromRoom = (roomId, socketId) => {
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
	const messages = rooms[roomId].messages;
	messages.push(message);
	if (messages.length > MAX_MESSAGES) messages.shift(); // keep only latest
};

const getAllMessages = (roomId) => rooms[roomId]?.messages || [];

// --- File Sharing ---

const validateFileMeta = (fileMeta) => {
	if (!fileMeta || typeof fileMeta !== 'object') return false;
	return (
		typeof fileMeta.fileId === 'string' &&
		typeof fileMeta.name === 'string' &&
		typeof fileMeta.size === 'number' &&
		typeof fileMeta.type === 'string'
	);
};

const createFileMeta = (roomId, fileId, fileMeta) => {
	if (!validateFileMeta(fileMeta)) return;
	if (!roomFiles[roomId]) roomFiles[roomId] = {};
	roomFiles[roomId][fileId] = { ...fileMeta, chunks: [] };
};

const addFileChunk = (roomId, fileId, chunk) => {
	const file = roomFiles[roomId]?.[fileId];
	if (!file) return;
	if (file.chunks.length < MAX_CHUNKS_PER_FILE) {
		file.chunks.push(chunk);
	}
};

const deleteChunkData = (roomId, fileId) => {
	if (roomFiles[roomId]?.[fileId]) {
		delete roomFiles[roomId][fileId];
	}
};

const getRoomFiles = (roomId) => roomFiles[roomId] || {};

const getRoomFilesArray = (roomId) => {
	const files = roomFiles[roomId] || {};
	return Object.entries(files).map(([id, file]) => ({ id, ...file }));
};

// --- Exports ---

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
	deleteChunkData,
	getRoomFiles,
	getRoomFilesArray,
};
