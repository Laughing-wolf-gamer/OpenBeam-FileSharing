import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import express from 'express';
import { Blog } from '../models/blog.model.js';

test('blog HTTP routes return article HTML, published-only 404s and real server errors', async () => {
    const buildDir = await mkdtemp(path.join(tmpdir(), 'openbeam-blog-test-'));
    const originalFind = Blog.findOne;
    const originalBuildDir = process.env.FRONTEND_BUILD_DIR;
    let server;
    try {
        await writeFile(path.join(buildDir, 'index.html'), '<html><head><title>Homepage</title></head><body><div id="root"></div><script src="/static/js/app.js"></script></body></html>');
        process.env.FRONTEND_BUILD_DIR = buildDir;
        const { default: router } = await import('./blog.page.route.js');
        const filters = [];
        Blog.findOne = filter => {
            filters.push(filter);
            return { lean: async () => {
                if (filter.slug === 'database-error') throw new Error('Database unavailable');
                return filter.slug === 'published' ? { slug: 'published', title: 'Published title', excerpt: 'Published description' } : null;
            } };
        };
        const app = express();
        app.use('/blog', router);
        app.use((error, req, res, next) => res.status(500).send('Server error'));
        server = await new Promise(resolve => {
            const listener = app.listen(0, '127.0.0.1', () => resolve(listener));
        });
        const origin = `http://127.0.0.1:${server.address().port}`;
        const response = await fetch(`${origin}/blog/published`);
        assert.equal(response.status, 200);
        const html = await response.text();
        assert.match(html, /<title>Published title<\/title>/);
        assert.match(html, /"@type":"BlogPosting"/);
        assert.match(html, /src="\/static\/js\/app.js"/);
        for (const slug of ['missing', 'draft']) {
            const missing = await fetch(`${origin}/blog/${slug}`);
            assert.equal(missing.status, 404);
            assert.match(await missing.text(), /name="robots" content="noindex"/);
        }
        assert.equal((await fetch(`${origin}/blog/database-error`)).status, 500);
        assert.ok(filters.every(filter => filter.status === 'published'));
    } finally {
        Blog.findOne = originalFind;
        if (originalBuildDir === undefined) delete process.env.FRONTEND_BUILD_DIR;
        else process.env.FRONTEND_BUILD_DIR = originalBuildDir;
        if (server) await new Promise(resolve => server.close(resolve));
        assert.equal(path.dirname(path.resolve(buildDir)), path.resolve(tmpdir()));
        assert.ok(path.basename(buildDir).startsWith('openbeam-blog-test-'));
        await rm(buildDir, { recursive: true, force: true });
    }
});
