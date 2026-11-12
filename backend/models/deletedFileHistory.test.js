import test from 'node:test';
import assert from 'node:assert/strict';
import File from './File.model.js';
import Archive from './files.upload.backup.js';
import { getDeletedFileHistory } from '../controllers/deletedFiles.controller.js';

test('deletion hook preserves metadata and original dates without retaining file contents or paths', async () => {
    const original = Archive.insertMany;
    let archived;
    Archive.insertMany = async rows => { archived = rows; };
    try {
        const hook = File.schema.s.hooks._pres.get('deleteOne').find(item => item.document === true);
        const createdAt = new Date('2026-01-01');
        await hook.fn.call({ fileId: 'file', filename: 'example.txt', userId: 'owner', createdAt, expiresAt: createdAt, downloadCount: 4, filePath: '/private/path', password: 'secret' });
        assert.equal(archived[0].uploadedAt, createdAt);
        assert.equal(archived[0].downloadCount, 4);
        assert.equal(archived[0].status, 'expired');
        assert.equal(archived[0].originalExpiresAt, createdAt);
        assert.ok(archived[0].deletedAt instanceof Date);
        assert.ok(archived[0].expiresAt > archived[0].deletedAt);
        assert.equal(archived[0].filePath, undefined);
        assert.equal(archived[0].password, undefined);
    } finally { Archive.insertMany = original; }
});

test('user history is scoped to the authenticated owner and excludes expired records', async () => {
    const originalFind = Archive.find, originalCount = Archive.countDocuments;
    const filters = [];
    Archive.find = filter => {
        filters.push(filter);
        const chain = { select: () => chain, sort: () => chain, skip: () => chain, limit: () => chain, lean: async () => [] };
        return chain;
    };
    Archive.countDocuments = async filter => { filters.push(filter); return 0; };
    try {
        let body;
        const res = { set: () => res, json: value => { body = value; } };
        await getDeletedFileHistory({ user: { id: 'signed-in-owner' }, query: { userId: 'someone-else', page: '-10' } }, res, error => { throw error; });
        assert.equal(body.page, 1);
        for (const filter of filters) {
            assert.equal(filter.userId, 'signed-in-owner');
            assert.ok(filter.expiresAt.$gt instanceof Date);
        }
    } finally { Archive.find = originalFind; Archive.countDocuments = originalCount; }
});
