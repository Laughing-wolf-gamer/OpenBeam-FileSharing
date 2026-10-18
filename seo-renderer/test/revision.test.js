import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seoRevision, trackSeoChanges } from '../../backend/lib/seoRevision.js';
test('content responses invalidate before acknowledgement, including failed responses after writes', () => {
    for (const url of ['/admin/blogs/id', '/settings/update-seo', '/legal/update-legal', '/homepage/update-home-page']) {
        const before = seoRevision(); let seen;
        const res = { statusCode: 500, end() { seen = seoRevision(); } };
        trackSeoChanges({ method: 'PATCH', url }, res, () => {});
        res.end(); assert.notEqual(before, seen);
    }
});
test('read-only requests and transfer endpoints do not invalidate the SEO cache', () => {
    const before = seoRevision();
    for (const req of [{ method: 'GET', url: '/settings' }, { method: 'POST', url: '/upload' }, { method: 'POST', url: '/webhooks' }]) {
        const res = { end() {} }; trackSeoChanges(req, res, () => {}); res.end();
    }
    assert.equal(seoRevision(), before);
});
