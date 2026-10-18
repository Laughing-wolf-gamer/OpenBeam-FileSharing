import { readFile } from 'node:fs/promises';
import { timingSafeEqual } from 'node:crypto';
import { HtmlCache } from './cache.js';
import { pages } from './content.js';
import { render, metadata, escape } from './render.js';
export function createHandler(config, request = fetch) {
    const cache = new HtmlCache(config.ttl, config.maxEntries);
    let revision;
    const api = async path => {
        const response = await request(new URL(path, config.apiUrl), { signal: AbortSignal.timeout(config.timeout), headers: { Accept: 'application/json' }, redirect: 'error' });
        if (response.status === 404) return null;
        if (!response.ok) throw new Error(`Backend status ${response.status}`);
        return response.json();
    };
    const load = async path => {
        const [settingsResponse, legalResponse] = await Promise.all([api('/api/settings?renderer=1'), api('/api/legal/full-legal-data?renderer=1')]);
        const data = { settings: settingsResponse?.settings || {}, legal: legalResponse?.legalSettings || {} };
        if (path === '/') data.home = (await api('/api/homepage?renderer=1'))?.homePageData || {};
        if (path === '/blog') data.posts = (await api('/api/blogs?renderer=1&limit=100'))?.blogs || [];
        if (path.startsWith('/blog/')) {
            data.post = (await api(`/api/blogs/slug/${encodeURIComponent(decodeURIComponent(path.slice(6)))}?renderer=1`))?.blog;
            if (!data.post || data.post.status !== 'published') return { status: 404, html: render(await readFile(config.template, 'utf8'), path, {}, config.publicUrl, true) };
        }
        return { status: 200, html: render(await readFile(config.template, 'utf8'), path, data, config.publicUrl) };
    };
    const sitemap = async () => {
        const [settingsResponse, legalResponse] = await Promise.all([api('/api/settings?renderer=1'), api('/api/legal/full-legal-data?renderer=1')]);
        const data = { settings: settingsResponse?.settings || {}, legal: legalResponse?.legalSettings || {} };
        const urls = new Map();
        for (const path of Object.keys(pages)) {
            const meta = metadata(path, data, config.publicUrl);
            if (!/noindex/i.test(meta.robots) && new URL(meta.canonical).origin === new URL(config.publicUrl).origin) urls.set(meta.canonical, '');
        }
        let page = 1, totalPages = 1;
        do {
            const response = await api(`/api/blogs?renderer=1&limit=100&page=${page}`);
            if (!response) throw new Error('Blog listing unavailable');
            totalPages = response.pagination?.totalPages || 1;
            for (const post of response.blogs || []) {
                if (post.status !== 'published' || /noindex/i.test(post.seo?.robots || '')) continue;
                const url = metadata(`/blog/${encodeURIComponent(post.slug)}`, { ...data, post }, config.publicUrl).canonical;
                const date = post.updatedAt || post.publishedAt || post.createdAt;
                const lastmod = date && Number.isFinite(Date.parse(date)) ? `<lastmod>${new Date(date).toISOString()}</lastmod>` : '';
                if (new URL(url).origin === new URL(config.publicUrl).origin) urls.set(url, lastmod);
            }
        } while (++page <= totalPages);
        return { status: 200, html: `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${[...urls].map(([url, date]) => `<url><loc>${escape(url)}</loc>${date}</url>`).join('')}</urlset>` };
    };
    return async (req, res) => {
        const send = (status, body, type = 'text/html') => { res.writeHead(status, { 'Content-Type': `${type}; charset=utf-8`, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...(status >= 400 ? { 'X-Robots-Tag': 'noindex' } : {}) }); res.end(req.method === 'HEAD' ? '' : body); };
        try {
            const url = new URL(req.url, 'http://renderer.internal');
            const path = url.pathname;
            if (path === '/health') return send(200, JSON.stringify({ status: 'ok' }), 'application/json');
            if (path === '/internal/cache/invalidate') {
                const supplied = Buffer.from(req.headers.authorization || '');
                const expected = Buffer.from(`Bearer ${config.secret}`);
                if (!config.secret || supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return send(403, 'Forbidden');
                if (req.method !== 'POST') return send(405, 'Method not allowed');
                cache.clear(); return send(200, '{"invalidated":true}', 'application/json');
            }
            if (!['GET', 'HEAD'].includes(req.method)) return send(405, 'Method not allowed');
            if (path === '/robots.txt') return send(200, `User-agent: *\nAllow: /\nSitemap: ${config.publicUrl}/sitemap.xml\n`, 'text/plain');
            const normalized = path.replace(/\/+$/, '') || '/';
            if (!pages[normalized] && !/^\/blog\/[^/]+$/.test(normalized) && normalized !== '/sitemap.xml') return send(404, 'Not found');
            if (normalized !== path) { res.writeHead(308, { Location: normalized + url.search }); return res.end(); }
            const health = await api('/api/health-check');
            if (!health?.seoRevision) throw new Error('Backend SEO revision missing');
            if (health.seoRevision !== revision) { revision = health.seoRevision; cache.clear(); }
            const result = await cache.get(path, () => path === '/sitemap.xml' ? sitemap() : load(path));
            return send(result.status, result.html, path === '/sitemap.xml' ? 'application/xml' : 'text/html');
        } catch (error) {
            console.error(JSON.stringify({ level: 'error', event: 'seo_render_failed', message: error.message }));
            return send(503, '<h1>Temporarily unavailable</h1><p>Please try again shortly.</p>');
        }
    };
}
