import redis from "./connectRed.js";

// Room meta
export async function createRoom(roomId, meta) {
  // Set meta and initialize E2E fields
  await redis.hmset(`room:${roomId}:meta`, {
    ...meta,
    e2e_enabled: false,
    e2e_salt: '',
    e2e_version: '',
  });
}

export async function getRoom(roomId) {
  const meta = await redis.hgetall(`room:${roomId}:meta`);
  if (Object.keys(meta).length === 0) return null;
  // Parse E2E fields
  const e2e = {
    enabled: meta.e2e_enabled === 'true',
    salt: meta.e2e_salt || null,
    version: meta.e2e_version || null,
    readyPeers: new Set(await redis.smembers(`room:${roomId}:e2e_readyPeers`)),
  };
  // Remove E2E fields from meta
  delete meta.e2e_enabled;
  delete meta.e2e_salt;
  delete meta.e2e_version;
  // Get users
  const users = await redis.smembers(`room:${roomId}:users`);
  return { meta: { ...meta, e2e }, users };
}

export async function getRoomList() {
  const keys = await redis.keys('room:*:meta');
  const list = [];
  for (const key of keys) {
    const roomId = key.split(':')[1];
    const meta = await redis.hgetall(key);
    const usersCount = await redis.scard(`room:${roomId}:users`);
    list.push({
      roomId,
      name: meta.name,
      isPasswordProtected: meta.isPasswordProtected === 'true',
      usersCount,
      maxUsers: meta.maxUsers,
      expiresAt: meta.expiresAt,
      isActive: meta.isActive === 'true',
    });
  }
  return list;
}

// Users
export async function addUserToRoom(roomId, socketId) {
  await redis.sadd(`room:${roomId}:users`, socketId);
}

export async function removeUserFromRoom(roomId, socketId) {
  await redis.srem(`room:${roomId}:users`, socketId);
  // Optionally, delete room if empty and not persistent
  const usersCount = await redis.scard(`room:${roomId}:users`);
  const meta = await redis.hgetall(`room:${roomId}:meta`);
  if (usersCount === 0 && meta.persistent !== 'true') {
    await redis.del(
      `room:${roomId}:meta`,
      `room:${roomId}:users`,
      `room:${roomId}:messages`,
      `room:${roomId}:e2e_readyPeers`
    );
  }
}

export async function getUsersInRoom(roomId) {
  return await redis.smembers(`room:${roomId}:users`);
}

// Messages
export async function addMessageToRoom(roomId, message) {
  await redis.rpush(`room:${roomId}:messages`, JSON.stringify(message));
}

export async function getAllMessages() {
  const keys = await redis.keys('room:*:messages');
  const messages = {};
  for (const key of keys) {
    const roomId = key.split(':')[1];
    const msgs = await redis.lrange(key, 0, -1);
    messages[roomId] = msgs.map(m => JSON.parse(m));
  }
  return messages;
}

// E2E Encryption
export async function enableE2E(roomId, { salt, version }) {
  await redis.hmset(`room:${roomId}:meta`, {
    e2e_enabled: true,
    e2e_salt: salt,
    e2e_version: version || 'v1',
  });
  await redis.del(`room:${roomId}:e2e_readyPeers`); // reset ready peers
}

export async function markPeerReady(roomId, peerId) {
  await redis.sadd(`room:${roomId}:e2e_readyPeers`, peerId);
}

export async function isEncryptionEnforced(roomId) {
  const meta = await redis.hgetall(`room:${roomId}:meta`);
  if (!meta || meta.e2e_enabled !== 'true') return false;
  const readyPeers = await redis.scard(`room:${roomId}:e2e_readyPeers`);
  return readyPeers > 0;
}

export async function getE2E(roomId) {
  const meta = await redis.hgetall(`room:${roomId}:meta`);
  if (!meta) return null;
  return {
    enabled: meta.e2e_enabled === 'true',
    salt: meta.e2e_salt || null,
    version: meta.e2e_version || null,
    readyPeers: new Set(await redis.smembers(`room:${roomId}:e2e_readyPeers`)),
  };
}