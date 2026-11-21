import axiosInstance from './axiosInstance';
import { isBrowser } from './browser';

const campaignFields = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_id', 'utm_content', 'utm_term'];
const adFields = ['gclid', 'gbraid', 'wbraid'];
const safeValue = /^[a-z0-9 _+.~-]{1,150}$/i;

export function landingAttribution(analytics, marketing, includeReferrer) {
	const touch = {};
	if (!isBrowser || !analytics) return touch;
	const fields = marketing ? [...campaignFields, ...adFields] : campaignFields;
	const params = new URLSearchParams(window.location.search);
	for (const field of fields) {
		const value = params.get(field);
		if (value && safeValue.test(value)) touch[field] = value;
	}
	try {
		const referrer = new URL(document.referrer);
		if (includeReferrer && /^https?:$/.test(referrer.protocol) && referrer.origin !== window.location.origin) {
			touch.referrer = referrer.hostname;
		}
	} catch { /* Direct entry. */ }
	return touch;
}

let pending;
let recordedKey;
export function recordLanding(touch) {
	const key = JSON.stringify(touch);
	if (key === recordedKey) return pending;
	recordedKey = key;
	pending = axiosInstance.post('/analytics/attribution', touch, { timeout: 1500 }).catch(() => {
		if (recordedKey === key) recordedKey = undefined;
	});
	return pending;
}

export async function attributionHeaders() {
	await pending;
	try {
		const visitorId = localStorage.getItem('anonId');
		return visitorId ? { 'x-anon-id': visitorId } : {};
	} catch {
		return {};
	}
}
