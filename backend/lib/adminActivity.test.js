import test from 'node:test';
import assert from 'node:assert/strict';
import AdminActivity from '../models/adminActivity.model.js';
import logger from './winston.utils.js';
import { recordAdminActivity, trackDownloadAttempt, trackPremiumService } from './adminActivity.js';
import { EventEmitter } from 'node:events';

test('download attempts record the authenticated user once and continue the request', async () => {
    const original = AdminActivity.create;
    const records = [];
    AdminActivity.create = async activity => { records.push(activity); };
    try {
        let continued = 0;
        trackDownloadAttempt({ params: { id: 'shared-file' }, user: { id: 'user-123' } }, {}, () => continued++);
        assert.equal(continued, 1);
        assert.deepEqual(records, [{ type: 'download_attempt', userId: 'user-123', resourceId: 'shared-file' }]);
    } finally { AdminActivity.create = original; }
});

test('notification storage failure does not reject payment or download activity', async () => {
    const originalCreate = AdminActivity.create;
    const originalError = logger.error;
    let logged = false;
    AdminActivity.create = async () => { throw new Error('Storage unavailable'); };
    logger.error = () => { logged = true; };
    try {
        await assert.doesNotReject(recordAdminActivity({ type: 'token_checkout_started' }));
        assert.equal(logged, true);
    } finally { AdminActivity.create = originalCreate; logger.error = originalError; }
});

test('premium service usage records successful responses, excluding rejected requests', () => {
    const original = AdminActivity.create;
    const records = [];
    AdminActivity.create = async activity => { records.push(activity); };
    try {
        for (const statusCode of [201, 403, 500]) {
            const res = new EventEmitter();
            res.statusCode = statusCode;
            trackPremiumService('workspace.create')({ user: { id: 'user-123' }, params: {} }, res, () => {});
            res.emit('finish');
        }
        assert.equal(records.length, 1);
        assert.deepEqual(records[0].features, ['workspace.create']);
        assert.equal(records[0].type, 'premium_service_used');
        assert.equal(records[0].userId, 'user-123');
    } finally { AdminActivity.create = original; }
});

test('activity schema accepts tool and premium notifications', () => {
    for (const type of ['tool_used', 'premium_service_used']) {
        assert.equal(new AdminActivity({ type, features: ['compress'] }).validateSync(), undefined);
    }
    assert.ok(new AdminActivity({ type: 'unknown' }).validateSync());
});

test('duplicate events are suppressed while distinct users and resources remain visible', async () => {
    const original = AdminActivity.create;
    const records = [];
    AdminActivity.create = async activity => { records.push(activity); };
    try {
        const activity = { type: 'download_attempt', resourceId: 'dedupe-file', userId: 'alice' };
        await recordAdminActivity(activity);
        await recordAdminActivity(activity);
        await recordAdminActivity({ ...activity, userId: 'bob' });
        await recordAdminActivity({ ...activity, resourceId: 'different-file' });
        assert.equal(records.length, 3);
    } finally { AdminActivity.create = original; }
});
