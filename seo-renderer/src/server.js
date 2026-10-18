import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHandler } from './app.js';
const number = (name, fallback) => { const value = Number(process.env[name] || fallback); if (!Number.isSafeInteger(value) || value <= 0) throw new Error(`Invalid ${name}`); return value; };
const root = fileURLToPath(new URL('../', import.meta.url));
const config = {
    publicUrl: new URL(process.env.PUBLIC_URL || 'https://openbeam.cloud').origin,
    apiUrl: process.env.API_URL || 'http://127.0.0.1:5000',
    template: path.resolve(root, process.env.FRONTEND_BUILD_DIR || '../frontend/build', 'index.html'),
    ttl: number('CACHE_TTL_MS', 60000), maxEntries: number('CACHE_MAX_ENTRIES', 500), timeout: number('API_TIMEOUT_MS', 5000), secret: process.env.INVALIDATION_SECRET,
};
if (!config.secret || config.secret.length < 32) throw new Error('INVALIDATION_SECRET must contain at least 32 characters');
const apiUrl = new URL(config.apiUrl);
if (apiUrl.protocol !== 'https:' && !['localhost', '127.0.0.1', '[::1]'].includes(apiUrl.hostname)) throw new Error('Remote backend requires HTTPS');
const server = http.createServer(createHandler(config));
server.requestTimeout = 15000;
server.headersTimeout = 10000;
server.listen(number('PORT', 3100), process.env.HOST || '127.0.0.1', () => console.log(JSON.stringify({ event: 'seo_renderer_started', port: server.address().port })));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => {
    server.close(() => process.exit(0));
    setTimeout(() => { server.closeAllConnections(); process.exit(1); }, 10000).unref();
});
