import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { HtmlCache } from '../src/cache.js';
import { createHandler } from '../src/app.js';
import { render, metadata } from '../src/render.js';
const shell = '<html><head><title>Old</title><meta name="description" content="old"><link rel="canonical" href="https://old.test"></head><body><div id="root"></div><script src="/static/app.js"></script></body></html>';
const base = 'https://openbeam.cloud';
test('page metadata, escaping, canonical and visible content', () => {
    const data = { legal: { seo: { FolderUploadPageSeo: { title: 'Folder SEO', description: 'Folder description', cannonical: '/folder-upload' } } } };
    const html = render(shell, '/folder-upload', data, base);
    assert.match(html, /<title>Folder SEO<\/title>/);
    assert.match(html, /<h1>Upload Folder &amp; Share<\/h1>/);
    assert.match(html, /href="https:\/\/openbeam.cloud\/folder-upload"/);
    assert.equal((html.match(/name="description"/g) || []).length, 1);
    assert.match(html, /src="\/static\/app.js"/);
    assert.equal(metadata('/upload', { legal: { seo: { UploadPageSeo: { cannonical: 'javascript:alert(1)' } } } }, base).canonical, base + '/upload');
});
test('full rich article, author and dates are sanitized and schema is parseable', () => {
    const post = { title: '</script><script>alert(1)</script>', slug: 'guide', content: '<h2>Full article</h2><p>Entire body</p><img src=x onerror="alert(1)"><script>alert(1)</script>', author: { name: 'Writer' }, publishedAt: '2026-10-01', status: 'published' };
    const html = render(shell, '/blog/guide', { post }, base);
    assert.match(html, /<h2>Full article<\/h2><p>Entire body<\/p>/);
    assert.match(html, /By Writer/);
    assert.doesNotMatch(html, /onerror|<script>alert/);
    const schema = JSON.parse(html.match(/type="application\/ld\+json">(.*?)<\/script>/)[1]);
    assert.equal(schema.headline, post.title);
    assert.equal(schema.datePublished, post.publishedAt);
});
test('cache coalesces misses, expires, bounds entries and rejects stale fills after invalidation', async () => {
    const cache = new HtmlCache(1, 2);
    let calls = 0;
    const load = async () => { calls++; return { status: 200, html: 'ok' }; };
    await Promise.all([cache.get('a', load), cache.get('a', load)]);
    assert.equal(calls, 1);
    await new Promise(resolve => setTimeout(resolve, 5));
    await cache.get('a', load); assert.equal(calls, 2);
    let release;
    const pending = cache.get('b', () => new Promise(resolve => { release = resolve; }));
    await Promise.resolve(); cache.clear(); release({ status: 200 }); await pending;
    assert.equal(cache.entries.size, 0);
    for (const key of ['a', 'b', 'c']) await cache.get(key, load);
    assert.equal(cache.entries.size, 2);
});
test('HTTP routes: revision invalidation, publication, sitemap, failures, auth and redirects', async () => {
    let revision = 'one', title = 'Admin title', published = true, failed = false, settingsCalls = 0;
    const mock = async input => {
        const url = new URL(input);
        if (failed) throw new Error('Backend unavailable');
        let body = {};
        let status = 200;
        if (url.pathname === '/api/health-check') body = { seoRevision: revision };
        if (url.pathname === '/api/settings') { settingsCalls++; body = { settings: { seo: { metaTitle: title, metaDescription: 'Admin description' } } }; }
        if (url.pathname.includes('/api/legal')) body = { legalSettings: { seo: { UploadPageSeo: { robots: 'noindex' } } } };
        if (url.pathname.includes('/api/homepage')) body = { homePageData: { HeroContent: { title: 'Visible hero', description: 'Real home content' } } };
        if (url.pathname === '/api/blogs') body = { blogs: [{ slug: 'guide', title: 'Guide', status: 'published', updatedAt: '2026-10-01' }, { slug: 'draft', status: 'draft' }, { slug: 'excluded', status: 'published', seo: { robots: 'noindex, follow' } }], pagination: { totalPages: 1 } };
        if (url.pathname.includes('/api/blogs/slug/')) { status = published && url.pathname.endsWith('/guide') ? 200 : 404; body = { blog: { status: 'published', slug: 'guide', title: 'Guide', content: '<p>Full body</p>' } }; }
        return new Response(JSON.stringify(body), { status });
    };
    const server = http.createServer(createHandler({ apiUrl: 'http://backend', publicUrl: base, template: fileURLToPath(new URL('../../frontend/public/index.html', import.meta.url)), ttl: 60000, maxEntries: 10, timeout: 100, secret: 'test-secret' }, mock));
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const origin = `http://127.0.0.1:${server.address().port}`;
    const get = path => fetch(origin + path);
    try {
        let response = await get('/'); let html = await response.text();
        assert.equal(response.status, 200); assert.match(html, /<title>Admin title<\/title>/); assert.match(html, /Visible hero/); assert.match(html, /Real home content/);
        const count = settingsCalls; await get('/'); assert.equal(settingsCalls, count);
        title = 'Updated admin title'; revision = 'two'; assert.match(await (await get('/')).text(), /Updated admin title/);
        assert.match(await (await get('/blog/guide')).text(), /Full body/);
        published = false; revision = 'three'; response = await get('/blog/guide'); assert.equal(response.status, 404); assert.equal(response.headers.get('x-robots-tag'), 'noindex');
        assert.equal((await get('/blog/missing')).status, 404);
        response = await get('/sitemap.xml'); html = await response.text(); assert.match(html, /<loc>https:\/\/openbeam.cloud\/folder-upload<\/loc>/); assert.doesNotMatch(html, /draft|excluded|<loc>https:\/\/openbeam.cloud\/upload<\/loc>/); assert.match(html, /2026-10-01T00:00:00.000Z/);
        const redirect = await fetch(origin + '/folder-upload/', { redirect: 'manual' }); assert.equal(redirect.status, 308);
        assert.equal((await get('/profile')).status, 404); assert.equal((await get('/tools/fake')).status, 404);
        assert.equal((await get('/internal/cache/invalidate')).status, 403);
        response = await fetch(origin + '/internal/cache/invalidate', { method: 'POST', headers: { Authorization: 'Bearer test-secret' } }); assert.equal(response.status, 200);
        await get('/'); failed = true; assert.equal((await get('/')).status, 503);
        assert.equal((await get('/health')).status, 200);
    } finally { await new Promise(resolve => server.close(resolve)); }
});

test('homepage has over 400 visible words without script or navigation text and retains admin content', () => {
    const html = render(shell, '/', { home: {
        HeroContent: { title: 'Admin homepage heading', description: 'Admin homepage description' },
        whyChooseUs: [{ title: 'Admin feature', description: 'Admin feature details', enable: true }, { title: 'Disabled feature', enable: false }],
    } }, base);
    const main = html.match(/<main>([\s\S]*?)<\/main>/)[1];
    const words = main.replace(/<[^>]*>/g, ' ').trim().split(/\s+/);
    assert.ok(words.length > 400, `Only ${words.length} visible words`);
    assert.match(main, /Admin homepage heading/);
    assert.match(main, /Admin homepage description/);
    assert.match(main, /Admin feature details/);
    assert.doesNotMatch(main, /Disabled feature|sr-only|display:\s*none/);
    assert.doesNotMatch(render(shell, '/upload', {}, base), /sharing-guide-title/);
});

test('homepage has exactly one H1 and canonical across legacy template attribute formats', () => {
    const template = shell.replace('</head>', `<link href="https://old.test/one" REL = "canonical"><link rel=canonical href="https://old.test/two"><link href="https://old.test/three" rel='alternate canonical'><link rel="stylesheet" href="/keep.css"></head>`);
    const html = render(template, '/', { home: { HeroContent: { title: 'Admin homepage title' } } }, base);
    assert.equal((html.match(/<h1\b/gi) || []).length, 1);
    assert.equal((html.match(/<link[^>]+rel="canonical"/gi) || []).length, 1);
    assert.doesNotMatch(html, /https:\/\/old.test/);
    assert.match(html, /href="https:\/\/openbeam.cloud\/"/);
    assert.match(html, /href="\/keep.css"/);
});
