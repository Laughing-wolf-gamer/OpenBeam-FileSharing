import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { createLocalTransferApp } from './server.js';

const temporaryDirectories = [];
after(async () => {
	await Promise.all(temporaryDirectories.map(directory => rm(directory, { recursive: true, force: true })));
});

function closeServer(server) {
	if (!server.listening) return Promise.resolve();
	server.closeAllConnections();
	return new Promise((resolve, reject) => {
		server.close(error => error ? reject(error) : resolve());
	});
}

async function startTestServer(options = {}) {
	const storageDirectory = await mkdtemp(path.join(os.tmpdir(), 'openbeam-local-transfer-'));
	temporaryDirectories.push(storageDirectory);
	const service = await createLocalTransferApp({
		storageDirectory,
		maxFileBytes: 16,
		maxStorageBytes: 24,
		...options,
	});
	const server = createServer(service.app);
	server.listen(0, '127.0.0.1');
	await once(server, 'listening');
	return {
		...service,
		server,
		url: `http://127.0.0.1:${server.address().port}`,
		close: () => closeServer(server),
	};
}

async function establishSession(url, token) {
	const response = await fetch(`${url}/api/session`, {
		method: 'POST',
		headers: { 'X-Transfer-Token': token },
	});
	assert.equal(response.status, 200);
	const cookie = response.headers.get('set-cookie');
	assert.match(cookie, /HttpOnly/);
	assert.match(cookie, /SameSite=Strict/);
	return cookie.split(';', 1)[0];
}

test('requires a valid room link and rejects cross-origin requests', async t => {
	const service = await startTestServer({ token: 'a'.repeat(64) });
	t.after(() => service.close());

	const unauthorized = await fetch(`${service.url}/api/files`);
	assert.equal(unauthorized.status, 401);

	const invalidToken = await fetch(`${service.url}/api/session`, {
		method: 'POST',
		headers: { 'X-Transfer-Token': 'b'.repeat(64) },
	});
	assert.equal(invalidToken.status, 401);

	const crossOrigin = await fetch(`${service.url}/api/session`, {
		method: 'POST',
		headers: { 'X-Transfer-Token': service.token, Origin: 'http://attacker.example' },
	});
	assert.equal(crossOrigin.status, 403);

	const reboundHost = await fetch(`${service.url}/api/session`, {
		method: 'POST',
		headers: {
			'X-Transfer-Token': service.token,
			Host: 'attacker.example',
			Origin: 'http://attacker.example',
		},
	});
	assert.equal(reboundHost.status, 403);

	const roomInfo = await fetch(`${service.url}/api/room-info`, {
		headers: { 'X-Transfer-Token': service.token },
	});
	assert.equal(roomInfo.status, 200);
	const { inviteLinks } = await roomInfo.json();
	assert.ok(inviteLinks.length > 0);
	assert.ok(inviteLinks.every(link => link.url.includes(`/#${service.token}`)));

	const page = await fetch(service.url);
	assert.equal(page.status, 200);
	assert.match(await page.text(), /OpenBeam Local Transfer/);
});

test('uploads to parent storage, downloads on child, and restores the room after restart', async t => {
	const service = await startTestServer({ maxFileBytes: 32, maxStorageBytes: 48 });
	const cookie = await establishSession(service.url, service.token);
	const formData = new FormData();
	formData.append('file', new Blob(['local file contents']), 'lan-file.txt');
	const uploaded = await fetch(`${service.url}/api/files`, {
		method: 'POST',
		headers: { cookie },
		body: formData,
	});
	assert.equal(uploaded.status, 201);
	const { file } = await uploaded.json();
	assert.equal(file.name, 'lan-file.txt');
	assert.equal(file.size, 19);

	const download = await fetch(`${service.url}/api/files/${file.id}`, { headers: { cookie } });
	assert.equal(download.status, 200);
	assert.equal(await download.text(), 'local file contents');
	assert.match(download.headers.get('content-disposition'), /lan-file\.txt/);

	await service.close();
	const restored = await createLocalTransferApp({ storageDirectory: service.storageDirectory, maxFileBytes: 16, maxStorageBytes: 24 });
	assert.equal(restored.token, service.token);
	const restoredServer = createServer(restored.app);
	restoredServer.listen(0, '127.0.0.1');
	await once(restoredServer, 'listening');
	t.after(() => closeServer(restoredServer));
	const restoredList = await fetch(`http://127.0.0.1:${restoredServer.address().port}/api/files`, {
		headers: { 'X-Transfer-Token': restored.token },
	});
	assert.equal(restoredList.status, 200);
	assert.equal((await restoredList.json()).files[0].id, file.id);
});

test('enforces per-file and room storage limits', async t => {
	const service = await startTestServer();
	t.after(() => service.close());
	const cookie = await establishSession(service.url, service.token);

	const first = new FormData();
	first.append('file', new Blob(['1234567890123456']), 'first.bin');
	const firstResponse = await fetch(`${service.url}/api/files`, { method: 'POST', headers: { cookie }, body: first });
	assert.equal(firstResponse.status, 201);

	const exceedsRoom = new FormData();
	exceedsRoom.append('file', new Blob(['1234567890']), 'too-large-for-room.bin');
	const roomResponse = await fetch(`${service.url}/api/files`, { method: 'POST', headers: { cookie }, body: exceedsRoom });
	assert.equal(roomResponse.status, 413);

	const exceedsFile = new FormData();
	exceedsFile.append('file', new Blob(['12345678901234567']), 'too-large-file.bin');
	const fileResponse = await fetch(`${service.url}/api/files`, { method: 'POST', headers: { cookie }, body: exceedsFile });
	assert.equal(fileResponse.status, 413);

	const listing = await fetch(`${service.url}/api/files`, { headers: { cookie } });
	assert.equal((await listing.json()).files.length, 1);
});
