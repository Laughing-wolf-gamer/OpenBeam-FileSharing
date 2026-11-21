import assert from 'node:assert/strict';
import test from 'node:test';
import Visitor from '../models/visitorAttribution.model.js';
import CookieConsent from '../models/cookieConsent.model.js';
import LegalSettings from '../models/legal.modal.js';
import { readAttribution, recordAttribution } from './visitorAttribution.js';

test('server applies saved consent, preserves first touch, and only stores allowlisted attribution', async (t) => {
	const visitorId = 'existing-browser-id';
	const update = t.mock.method(Visitor, 'updateOne', async () => {});
	const consent = { preferences: new Map([['Analytics', true], ['Marketing', false]]) };
	t.mock.method(CookieConsent, 'findOne', async () => consent);
	t.mock.method(LegalSettings, 'findOne', () => ({ select: () => ({ lean: async () => ({ cookiePolicy: { version: '1' } }) }) }));
	const req = {
		get: () => visitorId,
		body: { utm_source: 'google', utm_term: 'user@example.com', token: 'secret', gclid: 'ad-click', referrer: 'search.example' },
	};
	const res = { sendStatus: code => assert.equal(code, 204) };

	await recordAttribution(req, res);
	const [filter, write, options] = update.mock.calls[0].arguments;
	assert.deepEqual(filter, { _id: visitorId });
	assert.deepEqual(options, { upsert: true });
	assert.equal(write.$setOnInsert.firstTouch, write.$set.lastTouch);
	const { at, ...touch } = write.$set.lastTouch;
	assert.deepEqual(touch, { utm_source: 'google', referrer: 'search.example' });
	assert.equal(+write.$set.expiresAt - +at, 90 * 24 * 60 * 60 * 1000);

	await recordAttribution({ ...req, body: {} }, res);
	assert.equal(update.mock.calls[1].arguments[1].$set.lastTouch, undefined);

	t.mock.method(Visitor, 'findOne', () => ({ lean: async () => ({
		firstTouch: { gclid: 'first', utm_source: 'google' },
		lastTouch: { wbraid: 'last', utm_source: 'google' },
	}) }));
	assert.deepEqual(await readAttribution(req), {
		visitorId,
		firstTouch: { utm_source: 'google' },
		lastTouch: { utm_source: 'google' },
	});

	consent.withdrawn = true;
	await recordAttribution(req, res);
	assert.equal(update.mock.calls.length, 2);
	assert.equal(await readAttribution(req), undefined);
});
