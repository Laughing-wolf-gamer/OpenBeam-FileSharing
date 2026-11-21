import VisitorAttribution from '../models/visitorAttribution.model.js';
import CookieConsent from '../models/cookieConsent.model.js';
import LegalSettings from '../models/legal.modal.js';

const campaignFields = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_id', 'utm_content', 'utm_term'];
const adFields = ['gclid', 'gbraid', 'wbraid'];
const safeValue = /^[a-z0-9 _+.~-]{1,150}$/i;

async function getAttributionConsent(req) {
	const visitorId = req.get('x-anon-id');
	if (!visitorId || !/^[a-z0-9-]{16,80}$/i.test(visitorId)) return {};
	const legal = await LegalSettings.findOne({}).select('cookiePolicy.version').lean();
	const version = legal?.cookiePolicy?.version || '';
	const account = req.user?.id && await CookieConsent.findOne({ userId: req.user.id, version });
	const consent = account || await CookieConsent.findOne({ visitorId, version });
	if (!consent || consent.withdrawn) return { visitorId };
	const preferences = Object.fromEntries(consent.preferences || []);
	return {
		visitorId,
		analytics: Object.entries(preferences).some(([key, value]) => value === true && /analytic|stat/i.test(key)),
		marketing: Object.entries(preferences).some(([key, value]) => value === true && /marketing|advertis/i.test(key)),
	};
}

export async function recordAttribution(req, res) {
	const { visitorId, analytics, marketing } = await getAttributionConsent(req);
	if (!analytics) return res.sendStatus(204);
	const fields = marketing ? [...campaignFields, ...adFields] : campaignFields;
	const touch = {};
	for (const field of fields) {
		const value = req.body?.[field];
		if (typeof value === 'string' && safeValue.test(value)) touch[field] = value;
	}
	const referrer = req.body?.referrer;
	if (typeof referrer === 'string' && /^[a-z0-9.-]{1,253}$/i.test(referrer)) touch.referrer = referrer;
	const attributed = Object.keys(touch).length > 0;
	touch.at = new Date();
	const expiresAt = new Date(+touch.at + 90 * 24 * 60 * 60 * 1000);
	const update = { $setOnInsert: { firstTouch: touch }, $set: { expiresAt } };
	if (attributed) update.$set.lastTouch = touch;
	else update.$setOnInsert.lastTouch = touch;
	try {
		await VisitorAttribution.updateOne({ _id: visitorId }, update, { upsert: true });
	} catch (error) {
		if (error.code !== 11000) throw error;
		await VisitorAttribution.updateOne({ _id: visitorId }, update);
	}
	return res.sendStatus(204);
}

export async function readAttribution(req) {
	const { visitorId, analytics, marketing } = await getAttributionConsent(req);
	if (!analytics) return;
	const visitor = await VisitorAttribution.findOne({ _id: visitorId, expiresAt: { $gt: new Date() } }).lean();
	if (!visitor) return;
	const { firstTouch, lastTouch } = visitor;
	if (!marketing) {
		for (const touch of [firstTouch, lastTouch]) {
			for (const field of adFields) delete touch?.[field];
		}
	}
	return { visitorId, firstTouch, lastTouch };
}
