import test from 'node:test';
import assert from 'node:assert/strict';
import { fileHistoryPipeline } from './fileHistoryList.js';

test('combined files query scopes both sources to the owner and paginates after deduplication', () => {
    const userId = '507f1f77bcf86cd799439011';
    const now = new Date();
    const pipeline = fileHistoryPipeline({ userId, filter: { userId, dropzoneFile: { $ne: true } }, sort: { createdAt: -1 }, page: 2, limit: 10, now });
    assert.equal(String(pipeline[0].$match.userId), userId);
    const archiveMatch = pipeline.find(stage => stage.$unionWith).$unionWith.pipeline[0].$match;
    assert.equal(String(archiveMatch.userId), userId);
    assert.equal(archiveMatch.expiresAt.$gt, now);
    const groupIndex = pipeline.findIndex(stage => stage.$group);
    const facetIndex = pipeline.findIndex(stage => stage.$facet);
    assert.ok(groupIndex < facetIndex);
    assert.equal(pipeline[facetIndex].$facet.files[1].$skip, 10);
    assert.equal(pipeline[facetIndex].$facet.files[2].$limit, 10);
});
