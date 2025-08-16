import { Server } from 'socket.io';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { InMemoryDB } from './inMemoryDB.js';
import LiveShare from '../models/liveShare.model.js';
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

		socket.on('join-room', async (data) => {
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
			// Persist (upsert) room in Mongo
			try {
				// Avoid Mongo conflict: do not target the same field with $setOnInsert & $set.
				// Validate createdBy is a valid ObjectId; if not, store null (prevents Cast errors seen earlier).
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
					{
						$setOnInsert: { roomId, createdBy: createdById },
						$set: { name, maxUsers, isPasswordProtected, expiresAt, isActive }
					},
					{ upsert: true, new: true }
				);
			} catch (err) {
				logger.error('LiveShare upsert error', err);
			}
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

		socket.on('leave-room', async ({ roomId }) => {
			socket.leave(roomId);
			db.removeUserFromRoom(roomId, socket.id);
			io.to(roomId).emit('room-users', db.getUsersInRoom(roomId));
			socket.emit('leave-room', { roomId });
			io.emit('room-list', db.getRoomList());
			try {
				// mark inactive if empty
				const room = db.getRoom(roomId);
				if (!room) {
					await LiveShare.findOneAndUpdate({ roomId }, { $set: { isActive: false } });
				}
			} catch (err) {
				logger.error('LiveShare leave update error', err);
			}
		});
        
		socket.on('file-meta', async ({ roomId, fileId, ...meta }) => {
			const room = db.getRoom(roomId);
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
			logger.info(`📁 Meta received: ${JSON.stringify({ roomId, fileId, ...meta })}`);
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

		socket.on('file-chunk', ({ roomId, fileId, chunk, isBase64, encrypted }, ack) => {
			const room = db.getRoom(roomId);
			if (room) {
				const currentUsers = room.users.length;
				const requiredUsers = room.meta.maxUsers || 0;
				if (requiredUsers > 0 && currentUsers < requiredUsers) {
					if (typeof ack === 'function') ack({ error: 'locked', detail: 'Not enough users in room' });
					return;
				}
			}
			// Enforce encryption only once at least one peer marked ready (prevents premature rejection)
			const enforce = db.isEncryptionEnforced(roomId);
			const normalizedIsBase64 = typeof isBase64 === 'boolean' ? isBase64 : false;
			console.log('Chunk received', { fileId, encrypted: !!encrypted, isBase64: normalizedIsBase64, enforce });
			if (enforce && !encrypted) {
				if (typeof ack === 'function') ack({ error: 'unencrypted', detail: 'Room requires encrypted chunks (ready)', encryption: { enforced: true }, isBase64: normalizedIsBase64 });
				return;
			}
			// Relay to others only (not back to sender) with consistent event name
			socket.to(roomId).emit('file-chunk', { fileId, chunk, isBase64: normalizedIsBase64, encrypted: !!encrypted });
			if (typeof ack === 'function') ack({ status: 'next', encryption: { enforced: enforce }, isBase64: normalizedIsBase64 });
		});

		socket.on('file-end', ({ roomId, platform, fileId }) => {
			const room = db.getRoom(roomId);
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

		socket.on('disconnect', async () => {
			const roomsList = db.getRoomList();
			roomsList.forEach(({ roomId }) => {
				db.removeUserFromRoom(roomId, socket.id);
				io.to(roomId).emit('room-users', db.getUsersInRoom(roomId));
			});
			io.emit('room-list', db.getRoomList());
			logger.info(`🔴 User disconnected: ${socket.id}`);
			try {
				// mark inactive rooms that got emptied
				await LiveShare.updateMany({ isActive: true }, [
					{ $set: { isActive: {
						$cond: [ { $in: [ '$roomId', db.getRoomList().map(r => r.roomId) ] }, true, false ]
					} } }
				]);
			} catch (err) {
				logger.error('LiveShare disconnect update error', err);
			}
		});

		logger.info(`🟢 User connected: ${socket.id} , ${db.getRoomList().length} rooms in DB`);
		io.emit('room-list', db.getRoomList());

		/* ===== End-to-End Encryption Handshake Events ===== */
		socket.on('e2e-init', ({ roomId, salt, version }, ack) => {
			const room = db.getRoom(roomId);
			if(!room){
				if(typeof ack ==='function') ack({ error:'room_not_found' });
				return;
			}
			// Only first initiator sets parameters; ignore if already enabled
			if(room.meta.e2e?.enabled){
				if(typeof ack==='function') ack({ status:'already-enabled', e2e: room.meta.e2e });
				return;
			}
			db.enableE2E(roomId, { salt, version });
			io.to(roomId).emit('e2e-status', { enabled:true, salt, version: version || 'v1' });
			if(typeof ack==='function') ack({ status:'enabled', e2e: { enabled:true, salt, version: version || 'v1' } });
		});

		socket.on('e2e-status', ({ roomId }, ack) => {
			const e2e = db.getE2E(roomId);
			if(typeof ack==='function') ack({ e2e });
		});

			socket.on('e2e-ready', ({ roomId, peerId }) => {
				db.markPeerReady(roomId, peerId);
				// Inform others that a peer is ready (clients can start sending encrypted data)
				socket.to(roomId).emit('e2e-peer-ready', { peerId });
			});
	});
};
