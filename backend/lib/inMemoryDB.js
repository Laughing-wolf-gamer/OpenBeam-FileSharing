export class InMemoryDB {
	constructor() {
		this.rooms = new Map();
	}

	createRoom(roomId, meta) {
		if (!this.rooms.has(roomId)) {
			this.rooms.set(roomId, {
				meta,
				users: [],
				messages: [],
				// removed files
			});
		}
	}

	getRoom(roomId) {
		return this.rooms.get(roomId);
	}

	getRoomList() {
		const list = [];
		for (const [roomId, room] of this.rooms.entries()) {
			list.push({
				roomId,
				name: room.meta.name,
				isPasswordProtected: room.meta.isPasswordProtected,
				usersCount: room.users.length,
				maxUsers: room.meta.maxUsers,
				expiresAt: room.meta.expiresAt,
				isActive: room.meta.isActive,
			});
		}
		return list;
	}

	addUserToRoom(roomId, socketId) {
		const room = this.rooms.get(roomId);
		if (room && !room.users.includes(socketId)) {
			room.users.push(socketId);
		}
	}

	removeUserFromRoom(roomId, socketId) {
		const room = this.rooms.get(roomId);
		if (room) {
			room.users = room.users.filter(id => id !== socketId);
			if (room.users.length === 0 && !room.meta.persistent) {
				this.rooms.delete(roomId); // Delete empty non-persistent room
			}
		}
	}

	getUsersInRoom(roomId) {
		const room = this.rooms.get(roomId);
		return room ? room.users : [];
	}

	// Removed all file-related methods

	addMessageToRoom(roomId, message) {
		const room = this.rooms.get(roomId);
		if (room) {
			room.messages.push(message);
		}
	}

	getAllMessages() {
		const messages = {};
		for (const [roomId, room] of this.rooms.entries()) {
			messages[roomId] = room.messages;
		}
		return messages;
	}
}
