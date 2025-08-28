export class InMemoryDB {
	constructor() {
		this.rooms = new Map();
	}

	createRoom(roomId, meta) {
		if (!this.rooms.has(roomId)) {
			this.rooms.set(roomId, {
				meta: { ...meta, e2e: { enabled: false, salt: null, version: null, readyPeers: new Set() } },
				users: new Set(),
				messages: [],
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
				usersCount: room.users.size,
				maxUsers: room.meta.maxUsers,
				expiresAt: room.meta.expiresAt,
				isActive: room.meta.isActive,
			});
		}
		return list;
	}

	addUserToRoom(roomId, socketId) {
		const room = this.rooms.get(roomId);
		if (room) {
			room.users.add(socketId);
		}
	}

	removeUserFromRoom(roomId, socketId) {
		const room = this.rooms.get(roomId);
		if (room) {
			room.users.delete(socketId);
			if (room.users.size === 0 && !room.meta.persistent) {
				this.rooms.delete(roomId);
			}
		}
	}

	getUsersInRoom(roomId) {
		const room = this.rooms.get(roomId);
		return room ? Array.from(room.users) : [];
	}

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

	enableE2E(roomId, { salt, version }) {
		const room = this.rooms.get(roomId);
		if (room) {
			room.meta.e2e = { enabled: true, salt, version: version || 'v1', readyPeers: new Set() };
		}
	}

	markPeerReady(roomId, peerId){
		const room = this.rooms.get(roomId);
		if(room && room.meta.e2e?.enabled){
			room.meta.e2e.readyPeers.add(peerId);
		}
	}

	isEncryptionEnforced(roomId){
		const room = this.rooms.get(roomId);
		if(!room) return false;
		const e2e = room.meta.e2e;
		return !!(e2e?.enabled && e2e.readyPeers && e2e.readyPeers.size > 0);
	}

	getE2E(roomId) {
		const room = this.rooms.get(roomId);
		return room ? room.meta.e2e : null;
	}
}
