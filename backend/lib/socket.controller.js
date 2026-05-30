import { Server } from 'socket.io';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import * as roomDB from './redisRoomDB.js';
import LiveShare from '../models/liveShare.model.js';
import logger from './winston.utils.js';
dotenv.config();

let ioServer = null;

export const getSocketServer = () => ioServer;

export const emitWorkspaceEvent = (workspaceId, eventName, payload = {}) => {
	if (!ioServer || !workspaceId) return false;
	ioServer.to(`workspace:${workspaceId}`).emit(eventName, payload);
	return true;
};

export const emitToAdminDashboard = (eventName, payload = {}) => {
	if (!ioServer) return false;
	ioServer.to('admin-dashboard').emit(eventName, payload);
	return true;
};




export const initSocketServer = (httpServer, allowedOrigins) => {
	const io = new Server(httpServer, {
		cors: {
			origin: allowedOrigins,
			methods: ['GET', 'POST'],
			credentials: true,
		},
		transports: ['websocket', 'polling'],
	});

	ioServer = io;

	io.on('connection', async (socket) => {

		async function emitRoomUsers(roomId) {
			io.to(roomId).emit('room-users', await roomDB.getUsersInRoom(roomId));
		}
		async function emitRoomList() {
			io.emit('room-list', await roomDB.getRoomList());
		}
		socket.on('join-room', async (data) => {
			const {
				roomId, name, isPasswordProtected, password,
				maxUsers, createdAt, expiresAt, isActive, createdBy
			} = data;
			await roomDB.createRoom(roomId, { name, isPasswordProtected, password: isPasswordProtected ? password : null, maxUsers, createdAt, expiresAt, isActive, createdBy });
			await roomDB.addUserToRoom(roomId, socket.id);
			try {
				let createdById = null;
				if (createdBy && typeof createdBy === 'string' && /^[a-fA-F0-9]{24}$/.test(createdBy)) {
					createdById = createdBy;
				} else if (createdBy && mongoose.isObjectIdOrHexString && mongoose.isObjectIdOrHexString(createdBy)) {
					createdById = createdBy;
				} else if (createdBy) {
					logger.warn(`join-room: ignoring invalid createdBy value '${createdBy}'`);
				}
				await LiveShare.findOneAndUpdate(
					{ roomId },
					{ $setOnInsert: { roomId, createdBy: createdById }, $set: { name, maxUsers, isPasswordProtected, expiresAt, isActive } },
					{ upsert: true, new: true }
				);
			} catch (err) {
				logger.error('LiveShare upsert error', err);
			}
			socket.join(roomId);

			await emitRoomUsers(roomId);
			const r = await roomDB.getRoom(roomId);
			if(r){
				const meta = r.meta
				io.to(roomId).emit('room-meta', meta);
			}
			await emitRoomList();
		});

		socket.on('get-room-data', async ({ roomId }) => {
			const room = await roomDB.getRoom(roomId);
			if (room) {
				socket.emit('room-data', {
					...room.meta,
					usersCount: room.users.length
				});
			}
		});

		socket.on('leave-room', async ({ roomId }) => {
			socket.leave(roomId);
			await roomDB.removeUserFromRoom(roomId, socket.id);
			await emitRoomUsers(roomId);
			socket.emit('leave-room', { roomId });
			await emitRoomList();
			try {
				const room = await roomDB.getRoom(roomId);
				if (!room) {
					await LiveShare.findOneAndUpdate({ roomId }, { $set: { isActive: false } });
				}
			} catch (err) {
				logger.error('LiveShare leave update error', err);
			}
		});
        
		socket.on('file-meta', async ({ roomId, fileId, ...meta }) => {
			const room = await roomDB.getRoom(roomId);
			if (!room) return;
			// If E2E is enabled in room, meta should be flagged as encrypted (clients enforce)
			const e2e = room.meta.e2e;
			if (e2e?.enabled) {
				meta.e2e = { enabled: true, version: e2e.version };
			}
			const currentUsers = room.users.length;
			const requiredUsers = room.meta.maxUsers || 0;
			// If a maxUsers threshold is set and we haven't reached it, block sharing
			if (requiredUsers > 0 && currentUsers < requiredUsers) {
				// notify only sender that sharing is blocked
				socket.emit('file-blocked', {
					fileId,
					reason: `File sharing locked until ${requiredUsers} users join (currently ${currentUsers}).`
				});
				return;
			}
			// Broadcast to everyone else (exclude sender) to avoid duplicate reconstruction
			socket.to(roomId).emit('file-meta', { fileId, ...meta });
			// Update persistence: add first sharer/time if needed
			try {
				const update = {
					$addToSet: { sharedBetween: meta.uploadedBy ? meta.uploadedBy : undefined },
					$setOnInsert: { firstShareAt: new Date(), shareStarted: true },
					$inc: { totalFilesShared: 1 }
				};
				if (!meta.uploadedBy) delete update.$addToSet; // avoid adding undefined
				await LiveShare.findOneAndUpdate(
					{ roomId },
					{
						...update,
						$set: { lastShareAt: new Date() }
					},
					{ upsert: true }
				);
			} catch (err) {
				logger.error('LiveShare file-meta persist error', err);
			}
		});

		socket.on('file-chunk', async ({ roomId, fileId, chunk, isBase64, encrypted }, ack) => {
			const room = await roomDB.getRoom(roomId);
			if (room) {
				const currentUsers = room.users.length;
				const requiredUsers = room.meta.maxUsers || 0;
				if (requiredUsers > 0 && currentUsers < requiredUsers) {
					if (typeof ack === 'function') ack({ error: 'locked', detail: 'Not enough users in room' });
					return;
				}
			}
			// Enforce encryption only once at least one peer marked ready (prevents premature rejection)
			const enforce = await roomDB.isEncryptionEnforced(roomId);
			const normalizedIsBase64 = typeof isBase64 === 'boolean' ? isBase64 : false;
			if (enforce && !encrypted) {
				if (typeof ack === 'function') ack({ error: 'unencrypted', detail: 'Room requires encrypted chunks (ready)', encryption: { enforced: true }, isBase64: normalizedIsBase64 });
				return;
			}
			// Relay to others only (not back to sender) with consistent event name
			socket.to(roomId).emit('file-chunk', { fileId, chunk, isBase64: normalizedIsBase64, encrypted: !!encrypted });
			if (typeof ack === 'function') ack({ status: 'next', encryption: { enforced: enforce }, isBase64: normalizedIsBase64 });
		});

		socket.on('file-end', async ({ roomId, platform, fileId }) => {
			const room = await roomDB.getRoom(roomId);
			if (room) {
				const currentUsers = room.users.length;
				const requiredUsers = room.meta.maxUsers || 0;
				if (requiredUsers > 0 && currentUsers < requiredUsers) {
					return; // silently ignore end if locked
				}
			}
			socket.to(roomId).emit('file-end', { fileId, platform });
			logger.info(`✅ File transfer complete: ${JSON.stringify({ roomId, platform, fileId })}`);
		});

		socket.on('room-list', async () => {
			io.emit('room-list', await roomDB.getRoomList());
		});

		socket.on('verify-password', async (data) => {
			const { roomId, password } = data;
			const room = (await roomDB.getRoom(roomId))?.meta;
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

		socket.on('chat-message', async ({ roomId, message }) => {
			await roomDB.addMessageToRoom(roomId, message);
			io.to(roomId).emit('chat-message', { roomId, message });
		});

		socket.on('all-messages', async ({ roomId }) => {
			io.to(roomId).emit('all-chat', await roomDB.getAllMessages());
		});

		socket.on('join-workspace', ({ workspaceId }) => {
			if (!workspaceId) return;
			socket.join(`workspace:${workspaceId}`);
		});

		socket.on('leave-workspace', ({ workspaceId }) => {
			if (!workspaceId) return;
			socket.leave(`workspace:${workspaceId}`);
		});

		socket.on('disconnect', async () => {
			const roomsList = await roomDB.getRoomList();
			roomsList.forEach(async ({ roomId }) => {
				await roomDB.removeUserFromRoom(roomId, socket.id);
				emitRoomUsers(roomId);
			});
			emitRoomList();
			logger.info(`🔴 User disconnected: ${socket.id}`);
			try {
				// mark inactive rooms that got emptied
				await LiveShare.updateMany({ isActive: true }, [
					{ $set: { isActive: {
						$cond: [ { $in: [ '$roomId', (await roomDB.getRoomList()).map(r => r.roomId) ] }, true, false ]
					} } }
				]);
			} catch (err) {
				logger.error('LiveShare disconnect update error', err);
			}
		});

		logger.info(`🟢 User connected: ${socket.id} , ${(await roomDB.getRoomList()).length} rooms in DB`);
		emitRoomList();

		/* ===== End-to-End Encryption Handshake Events ===== */
		socket.on('admin-dashboard:join', async () => {
			socket.join('admin-dashboard');
			logger.info(`Admin dashboard socket joined: ${socket.id}`);
		});

		socket.on('admin-dashboard:leave', async () => {
			socket.leave('admin-dashboard');
			logger.info(`Admin dashboard socket left: ${socket.id}`);
		});

		socket.on('e2e-init', async ({ roomId, salt, version }, ack) => {
		const room = await roomDB.getRoom(roomId);
		if (!room) {
			if (typeof ack === 'function') ack({ error: 'room_not_found' });
			return;
		}
		if (room.meta.e2e?.enabled) {
			if (typeof ack === 'function') ack({ status: 'already-enabled', e2e: room.meta.e2e });
			return;
		}
		await roomDB.enableE2E(roomId, { salt, version });
		io.to(roomId).emit('e2e-status', { enabled: true, salt, version: version || 'v1' });
		if (typeof ack === 'function') ack({ status: 'enabled', e2e: { enabled: true, salt, version: version || 'v1' } });
		});

		socket.on('e2e-status', async ({ roomId }, ack) => {
		const e2e = await roomDB.getE2E(roomId);
		if (typeof ack === 'function') ack({ e2e });
		});

		socket.on('e2e-ready', async ({ roomId, peerId }) => {
		await roomDB.markPeerReady(roomId, peerId);
		socket.to(roomId).emit('e2e-peer-ready', { peerId });
		});
	});
};
