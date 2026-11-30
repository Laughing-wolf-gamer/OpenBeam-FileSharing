import crypto from 'node:crypto';
import fs from 'node:fs';
import { promises as fsPromises } from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import multer from 'multer';

const directory = path.dirname(fileURLToPath(import.meta.url));
const publicDirectory = path.join(directory, 'public');
const defaultStorageDirectory = path.join(directory, 'storage');
const roomTokenPattern = /^[a-f0-9]{64}$/;
const fileIdPattern = /^[a-f0-9-]{36}$/i;
const maxStoredFiles = 1000;
const defaultMaxFileBytes = 100 * 1024 ** 3;
const defaultMaxStorageBytes = 250 * 1024 ** 3;
const roomCookieName = 'openbeam_local_room';

function readPositiveInteger(value, fallback, name) {
	if (value === undefined || value === '') return fallback;
	const parsed = Number(value);
	if (!Number.isSafeInteger(parsed) || parsed <= 0) {
		throw new Error(`${name} must be a positive safe integer`);
	}
	return parsed;
}

async function getRoomToken(storageDirectory, configuredToken) {
	if (configuredToken !== undefined) {
		if (!roomTokenPattern.test(configuredToken)) throw new Error('Configured room token must be 64 lowercase hexadecimal characters');
		return configuredToken;
	}

	const tokenPath = path.join(storageDirectory, '.room-token');
	try {
		const existing = (await fsPromises.readFile(tokenPath, 'utf8')).trim();
		if (!roomTokenPattern.test(existing)) throw new Error('Stored local-transfer room token is invalid');
		return existing;
	} catch (error) {
		if (error.code !== 'ENOENT') throw error;
	}

	const token = crypto.randomBytes(32).toString('hex');
	try {
		await fsPromises.writeFile(tokenPath, token, { flag: 'wx', mode: 0o600 });
		return token;
	} catch (error) {
		if (error.code !== 'EEXIST') throw error;
		const existing = (await fsPromises.readFile(tokenPath, 'utf8')).trim();
		if (!roomTokenPattern.test(existing)) throw new Error('Stored local-transfer room token is invalid');
		return existing;
	}
}

function persistFileIndex(storageDirectory, files) {
	const indexPath = path.join(storageDirectory, 'index.json');
	const temporaryPath = path.join(storageDirectory, `.index-${crypto.randomUUID()}.tmp`);
	try {
		fs.writeFileSync(temporaryPath, JSON.stringify(files), { flag: 'wx', mode: 0o600 });
		fs.renameSync(temporaryPath, indexPath);
	} catch (error) {
		try {
			fs.unlinkSync(temporaryPath);
		} catch (cleanupError) {
			if (cleanupError.code !== 'ENOENT') throw cleanupError;
		}
		throw error;
	}
}

async function loadFileIndex(storageDirectory) {
	const indexPath = path.join(storageDirectory, 'index.json');
	let parsed;
	try {
		parsed = JSON.parse(await fsPromises.readFile(indexPath, 'utf8'));
	} catch (error) {
		if (error.code === 'ENOENT') return [];
		throw error;
	}
	if (!Array.isArray(parsed)) throw new Error('Local-transfer file index is invalid');

	const files = [];
	for (const entry of parsed) {
		if (
			!entry ||
			!fileIdPattern.test(entry.id) ||
			typeof entry.name !== 'string' ||
			!Number.isSafeInteger(entry.size) ||
			entry.size < 0 ||
			typeof entry.createdAt !== 'string'
		) {
			throw new Error('Local-transfer file index contains an invalid entry');
		}
		try {
			await fsPromises.access(path.join(storageDirectory, entry.id));
		} catch (error) {
			if (error.code === 'ENOENT') continue;
			throw error;
		}
		files.push({
			id: entry.id,
			name: entry.name,
			size: entry.size,
			contentType: typeof entry.contentType === 'string' ? entry.contentType : 'application/octet-stream',
			createdAt: entry.createdAt,
		});
	}
	if (files.length !== parsed.length) persistFileIndex(storageDirectory, files);
	return files;
}

function safeOriginalName(originalName) {
	const leafName = String(originalName || '').replace(/\\/g, '/').split('/').pop();
	const cleaned = leafName.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 255);
	return cleaned || 'unnamed-file';
}

function sameOriginRequest(req) {
	const origin = req.get('origin');
	if (!origin) return true;
	try {
		return new URL(origin).host.toLowerCase() === (req.get('host') || '').toLowerCase();
	} catch {
		return false;
	}
}

function localHostRequest(req) {
	const suppliedHost = req.get('host');
	if (!suppliedHost) return false;
	let hostname;
	try {
		hostname = new URL(`http://${suppliedHost}`).hostname;
	} catch {
		return false;
	}
	if (hostname === 'localhost' || hostname === '127.0.0.1') return true;
	return getLanAddresses().some(({ address }) => address === hostname);
}

function cookieToken(req) {
	const cookies = (req.get('cookie') || '').split(';');
	for (const cookie of cookies) {
		const separator = cookie.indexOf('=');
		if (separator < 0) continue;
		if (cookie.slice(0, separator).trim() === roomCookieName) {
			return cookie.slice(separator + 1).trim();
		}
	}
	return '';
}

function tokenMatches(candidate, token) {
	if (typeof candidate !== 'string' || candidate.length !== token.length) return false;
	return crypto.timingSafeEqual(Buffer.from(candidate), Buffer.from(token));
}

function getLanAddresses() {
	const addresses = [];
	for (const [interfaceName, entries] of Object.entries(os.networkInterfaces())) {
		for (const entry of entries || []) {
			if ((entry.family === 'IPv4' || entry.family === 4) && !entry.internal) {
				addresses.push({ interfaceName, address: entry.address });
			}
		}
	}
	return addresses;
}

export async function createLocalTransferApp(options = {}) {
	const storageDirectory = path.resolve(options.storageDirectory || process.env.LOCAL_TRANSFER_STORAGE || defaultStorageDirectory);
	const maxFileBytes = readPositiveInteger(options.maxFileBytes ?? process.env.LOCAL_TRANSFER_MAX_FILE_BYTES, defaultMaxFileBytes, 'LOCAL_TRANSFER_MAX_FILE_BYTES');
	const maxStorageBytes = readPositiveInteger(options.maxStorageBytes ?? process.env.LOCAL_TRANSFER_MAX_STORAGE_BYTES, defaultMaxStorageBytes, 'LOCAL_TRANSFER_MAX_STORAGE_BYTES');
	await fsPromises.mkdir(storageDirectory, { recursive: true });

	const token = await getRoomToken(storageDirectory, options.token);
	const files = await loadFileIndex(storageDirectory);
	const app = express();
	app.disable('x-powered-by');
	app.use((req, res, next) => {
		res.set({
			'Cache-Control': 'no-store',
			'Content-Security-Policy': "default-src 'self'; base-uri 'none'; connect-src 'self'; form-action 'self'; frame-ancestors 'none'; img-src 'self' data:; object-src 'none'; script-src 'self'; style-src 'self'",
			'Referrer-Policy': 'no-referrer',
			'X-Content-Type-Options': 'nosniff',
		});
		if (!localHostRequest(req) || !sameOriginRequest(req)) {
			return res.status(403).json({ error: 'Requests must use a local network address from this computer.' });
		}
		next();
	});

	app.post('/api/session', (req, res) => {
		if (!tokenMatches(req.get('x-transfer-token'), token)) {
			return res.status(401).json({ error: 'Invalid room link. Ask the host for the current link.' });
		}
		res.setHeader('Set-Cookie', `${roomCookieName}=${token}; Path=/api; HttpOnly; SameSite=Strict; Max-Age=28800`);
		return res.json({ ok: true });
	});

	const requireRoomAccess = (req, res, next) => {
		const suppliedToken = req.get('x-transfer-token') || cookieToken(req);
		if (!tokenMatches(suppliedToken, token)) {
			return res.status(401).json({ error: 'Open the room link provided by the host to continue.' });
		}
		next();
	};

	app.get('/api/files', requireRoomAccess, (req, res) => {
		res.json({
			files: files.map(({ id, name, size, contentType, createdAt }) => ({ id, name, size, contentType, createdAt })),
			maxFileBytes,
			maxStorageBytes,
			storedBytes: files.reduce((total, file) => total + file.size, 0),
			maxStoredFiles,
		});
	});

	app.get('/api/room-info', requireRoomAccess, (req, res) => {
		const port = req.socket.localPort;
		const addresses = getLanAddresses();
		if (!addresses.length) addresses.push({ interfaceName: 'This computer', address: '127.0.0.1' });
		res.json({
			inviteLinks: addresses.map(({ interfaceName, address }) => ({
				interfaceName,
				address,
				url: `http://${address}:${port}/#${token}`,
			})),
		});
	});

	app.post('/api/files', requireRoomAccess, (req, res, next) => {
		if (files.length >= maxStoredFiles) {
			return res.status(413).json({ error: `This room has reached its ${maxStoredFiles}-file limit.` });
		}
		const upload = multer({
			storage: multer.diskStorage({
				destination: storageDirectory,
				filename: (_request, _file, callback) => callback(null, crypto.randomUUID()),
			}),
			limits: { fileSize: maxFileBytes + 1, files: 1 },
		}).single('file');

		upload(req, res, error => {
			if (error) return next(error);
			void (async () => {
				if (!req.file) return res.status(400).json({ error: 'Choose a file to upload.' });
				if (req.file.size > maxFileBytes) {
					await fsPromises.unlink(req.file.path);
					return res.status(413).json({ error: `Files cannot exceed ${Math.floor(maxFileBytes / 1024 ** 3)} GB.` });
				}

				const storedBytes = files.reduce((total, file) => total + file.size, 0);
				if (storedBytes + req.file.size > maxStorageBytes) {
					await fsPromises.unlink(req.file.path);
					return res.status(413).json({ error: 'This room does not have enough free storage for that file.' });
				}

				const file = {
					id: req.file.filename,
					name: safeOriginalName(req.file.originalname),
					size: req.file.size,
					contentType: req.file.mimetype || 'application/octet-stream',
					createdAt: new Date().toISOString(),
				};
				files.unshift(file);
				try {
					persistFileIndex(storageDirectory, files);
				} catch (persistError) {
					files.splice(files.indexOf(file), 1);
					await fsPromises.unlink(req.file.path);
					throw persistError;
				}
				return res.status(201).json({ file });
			})().catch(next);
		});
	});

	app.get('/api/files/:id', requireRoomAccess, (req, res, next) => {
		if (!fileIdPattern.test(req.params.id)) return res.sendStatus(404);
		const file = files.find(entry => entry.id === req.params.id);
		if (!file) return res.sendStatus(404);
		res.download(path.join(storageDirectory, file.id), file.name, error => {
			if (error && !res.headersSent) next(error);
			else if (error) console.error('Local transfer download failed:', error.message);
		});
	});

	app.use(express.static(publicDirectory, { index: 'index.html', fallthrough: true }));
	app.use((error, _req, res, _next) => {
		if (error instanceof multer.MulterError) {
			const status = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
			const message = error.code === 'LIMIT_FILE_SIZE'
				? `Files cannot exceed ${Math.floor(maxFileBytes / 1024 ** 3)} GB.`
				: 'The upload could not be accepted.';
			return res.status(status).json({ error: message });
		}
		console.error('Local transfer request failed:', error);
		return res.status(500).json({ error: 'The local transfer failed. Check the host service logs.' });
	});

	return { app, token, storageDirectory, maxFileBytes, maxStorageBytes };
}

async function start() {
	const { app, token } = await createLocalTransferApp();
	const port = readPositiveInteger(process.env.LOCAL_TRANSFER_PORT, 8787, 'LOCAL_TRANSFER_PORT');
	const host = process.env.LOCAL_TRANSFER_HOST || '0.0.0.0';
	const server = http.createServer(app);
	await new Promise((resolve, reject) => {
		server.once('error', reject);
		server.listen(port, host, resolve);
	});

	console.log(`OpenBeam local transfer is running on port ${port}. Keep this process running.`);
	console.log('Open a room link on the parent and child devices connected to the same Wi-Fi/LAN:');
	const addresses = getLanAddresses();
	if (!addresses.length) console.log(`  http://localhost:${port}/#${token}`);
	for (const { interfaceName, address } of addresses) {
		console.log(`  ${interfaceName}: http://${address}:${port}/#${token}`);
	}
	console.log('Do not forward this port to the public internet. Allow it only on trusted private networks.');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
	start().catch(error => {
		console.error('Could not start OpenBeam local transfer:', error);
		process.exitCode = 1;
	});
}
