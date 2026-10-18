import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { renderBlogHtml } from './blogHtml.js';

const template = await readFile(new URL('../../frontend/public/index.html', import.meta.url), 'utf8');
const post = {
    slug: 'sharing-guide', title: 'Sharing guide', excerpt: 'Article excerpt',
    seo: { metaTitle: 'Custom SEO title', metaDescription: 'Custom description', keywords: ['sharing', 'guide'] },
    author: { name: 'Author' }, coverImage: '/cover.png',
    publishedAt: '2026-10-01T00:00:00Z', updatedAt: '2026-10-02T00:00:00Z',
};
const render = options => renderBlogHtml(template, { baseUrl: 'https://openbeam.cloud/', ...options });

test('initial article HTML has unique article metadata and parseable schema without JavaScript', () => {
    const html = render({ post });
    assert.match(html, /<title>Custom SEO title<\/title>/);
    assert.match(html, /name="description" content="Custom description"/);
    assert.match(html, /property="og:url" content="https:\/\/openbeam.cloud\/blog\/sharing-guide"/);
    assert.match(html, /name="twitter:image" content="https:\/\/openbeam.cloud\/cover.png"/);
    assert.equal((html.match(/property="og:title"/g) || []).length, 1);
    assert.equal((html.match(/name="description"/g) || []).length, 1);
    assert.equal((html.match(/rel="canonical"/g) || []).length, 1);
    assert.doesNotMatch(html, /og:image:secure_url|og:image:width/);
    const schema = JSON.parse(html.match(/type="application\/ld\+json">(.*?)<\/script>/)[1]);
    assert.equal(schema['@type'], 'BlogPosting');
    assert.equal(schema.dateModified, post.updatedAt);
    assert.match(html, /<h1>Sharing guide<\/h1>/);
    assert.match(html, /id="root"/);
});

test('metadata cannot break out of HTML attributes or JSON-LD scripts', () => {
    const malicious = '</script><script>alert("x")</script>';
    const html = render({ post: { ...post, title: malicious, seo: { metaTitle: malicious } } });
    assert.ok(!html.includes(malicious));
    const schema = JSON.parse(html.match(/type="application\/ld\+json">(.*?)<\/script>/)[1]);
    assert.equal(schema.headline, malicious);
});

test('listing has collection schema, configured SEO and crawlable article links', () => {
    const html = render({ posts: [post], seo: { title: 'Blog index', description: 'Latest guides' } });
    assert.match(html, /<title>Blog index<\/title>/);
    assert.match(html, /"@type":"CollectionPage"/);
    assert.match(html, /<a href="https:\/\/openbeam.cloud\/blog\/sharing-guide">Sharing guide<\/a>/);
    assert.doesNotMatch(html, /"@type":"BlogPosting"/);
});

test('missing article is explicitly excluded from indexing', () => {
    const html = render({ notFound: true });
    assert.match(html, /name="robots" content="noindex"/);
    assert.match(html, /<title>Article not found/);
});

test('missing optional SEO fields use the article and default image', () => {
    const html = render({ post: { ...post, seo: undefined, coverImage: undefined } });
    assert.match(html, /<title>Sharing guide<\/title>/);
    assert.match(html, /name="description" content="Article excerpt"/);
    assert.match(html, /property="og:image" content="https:\/\/openbeam.cloud\/og-image.png"/);
});
