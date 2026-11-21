import axiosInstance from './axiosInstance';
import { getPathname, isBrowser } from './browser';
import { landingAttribution, recordLanding } from './visitorAttribution';
import logger from './logger.utils';

let consentPreferences = {};
let consentVersion = null;
let queue = [];
let flushing = false;
let lastPageView;
let clickTrackingInitialized = false;

export function updateConsentForAnalytics(prefs, version){ 
	try {
		// Ignore undefined or null silently
		if(prefs == null) return;
		// Prevent overwriting previously accepted prefs with empty object (e.g. race on initial load)
		if(Object.keys(consentPreferences).length && typeof prefs === 'object' && !Array.isArray(prefs) && Object.keys(prefs).length === 0){
			logger.log('[analytics] skip empty consent overwrite');
			return;
		}
		let next;
		if(prefs instanceof Map){
			next = Object.fromEntries(prefs.entries());
		} else if(Array.isArray(prefs)) { // entries style
			next = Object.fromEntries(prefs);
		} else {
			next = { ...(prefs||{}) };
		}
		consentPreferences = next;
		consentVersion = version || null;
		if (isBrowser && process.env.REACT_APP_NODE_ENV === 'production') {
			const analytics = isAllowed();
			const marketing = analytics && marketingAllowed();
			window.gtag?.('consent', 'update', {
				analytics_storage: analytics ? 'granted' : 'denied',
				ad_storage: marketing ? 'granted' : 'denied',
				ad_user_data: marketing ? 'granted' : 'denied',
				ad_personalization: 'denied',
			});
			if (analytics) sendPageView();
			else {
				lastPageView = undefined;
				queue = [];
			}
		}
		logger.log('[analytics] consent preferences updated', consentPreferences, 'version:', consentVersion);
	} catch(e){
		logger.error('[analytics] failed to update consent prefs', e);
	}
}

function isAllowed(){
	// Assume categories: necessary, analytics, marketing etc. Only send if analytics true (or absent -> treat false)
	// Accept if explicit analytics true OR any key containing 'analytic' or 'stat' true.
	logger.log("[analytics] consent check", consentPreferences);
	if(consentPreferences.analytics === true) return true;
	const dynamic = Object.entries(consentPreferences).some(([k,v])=> v === true && (/analytic|stat/i.test(k)) );
	if(dynamic) return true;
	// If there are no preference keys yet (object empty) we skip (waiting for user action)
	if(Object.keys(consentPreferences).length === 0) return false;
	return false;
}

function marketingAllowed() {
	return Object.entries(consentPreferences).some(([key, value]) => value === true && /marketing|advertis/i.test(key));
}

async function flush(){
	if(!isAllowed() || flushing) return;
	if(!queue.length) return;
	flushing = true;
	const batch = queue.splice(0,25);
	for(const evt of batch){
		if (!isAllowed()) break;
		try {
			await axiosInstance.post('/analytics/event', evt, { withCredentials:true });
			logger.log("[analytics] event sent", evt);
		} catch (e){
			if(!evt._retried){ evt._retried = true; queue.push(evt); }
			logger.error('[analytics] send failed', e.message);
		}
	}
	flushing = false;
	if(queue.length) setTimeout(flush, 2000);
}

export function track(event, data={}){
	if(!isAllowed()) {
		return;
	}
	if(process.env.REACT_APP_NODE_ENV !== 'production') {
		logger.error('[analytics] blocked (consent missing) event:', event);
		return;
	}
	
	logger.log("[analytics] event queued", event);
	queue.push({ event, path: analyticsPath(), meta: {} });
	if(queue.length === 1) setTimeout(()=>flush(), 800);
	else if(queue.length >= 5) flush();
}

function sendPageView() {
	if (!isBrowser || !isAllowed() || process.env.REACT_APP_NODE_ENV !== 'production') return;
	try {
		const touch = landingAttribution(true, marketingAllowed(), lastPageView === undefined);
		const { referrer, ...campaign } = touch;
		const search = new URLSearchParams(campaign).toString();
		const pageLocation = window.location.origin + analyticsPath() + (search ? '?' + search : '');
		const key = JSON.stringify([window.location.pathname, search]);
		if (key === lastPageView) return;
		recordLanding(touch);
		lastPageView = key;
		window.gtag?.('event', 'page_view', {
			page_location: pageLocation,
			page_referrer: referrer ? 'https://' + referrer : '',
			page_title: 'OpenBeam',
		});
	} catch { /* Analytics must not affect navigation. */ }
}

export function trackPageView(){
	sendPageView();
	track('pageview');
}

export function trackClick(name, extra){
  	track('click', { name, ...extra });
}

export function initGlobalClickTracking(){
	if(clickTrackingInitialized) return;
	const handler = (e)=>{
		const el = e.target.closest('[data-analytics-click]');
		if(!el) return;
		const name = el.getAttribute('data-analytics-click') || el.tagName;
		const meta = {
			tag: el.tagName.toLowerCase(),
		};
		const val = el.getAttribute('data-analytics-value');
		if(val) meta.value = val;
		const cat = el.getAttribute('data-analytics-category');
		if(cat) meta.category = cat;
		if(el.id) meta.id = el.id;
		if(el.className && typeof el.className === 'string') meta.classes = el.className.split(/\s+/).slice(0,5).join(' ');
		const txt = el.innerText || el.textContent || '';
		if(txt.trim()) meta.text = txt.trim().slice(0,80);
		trackClick(name, meta);
	};
	document.addEventListener('click', handler, true);
	clickTrackingInitialized = true;
}
export const event = ({ action, params }) => {
	if(!isBrowser) return; 
  	window.gtag("event", action, params);
};

export function flushNow(){ flush(); }

if(isBrowser) {
	window.addEventListener('beforeunload', ()=>{ flushNow(); });
}


// Conversion payloads are intentionally fixed: never spread caller data here.
// IDs are used only in memory to suppress duplicate UI callbacks, never sent.
const conversionNames = new Set(['upload_started', 'upload_completed', 'share_link_created', 'signup_completed']);
const recordedConversions = new Set();
export function trackConversion(name, dedupeKey) {
    try {
        if (!conversionNames.has(name) || !isBrowser || !isAllowed()) return false;
        if (process.env.REACT_APP_NODE_ENV !== 'production' || typeof window.gtag !== 'function') return false;
        const key = dedupeKey ? `${name}:${dedupeKey}` : null;
        if (key && recordedConversions.has(key)) return false;
        window.gtag('event', name, {
            page_location: window.location.origin + '/',
            page_referrer: '',
            page_title: 'OpenBeam',
        });
        if (key) {
            if (recordedConversions.size >= 500) recordedConversions.delete(recordedConversions.values().next().value);
            recordedConversions.add(key);
        }
        return true;
    } catch { return false; } // Analytics must never interrupt uploads or signup.
}

// Never record dynamic route segments, searches, hashes, titles or DOM text.
const publicPaths = new Set(['/', '/upload', '/folder-upload', '/tools', '/blog', '/about', '/faq', '/contact', '/pricing', '/terms-of-service', '/privacy-policy']);
function analyticsPath() {
    const path = getPathname();
    return publicPaths.has(path) ? path : '/private';
}

// Fixed event schema: do not include URLs, filenames, customer details or gateway payloads.
const rechargeEvents = new Set(['token_recharge_prompt_viewed', 'token_recharge_clicked', 'token_package_selected', 'token_checkout_started', 'token_purchase_completed', 'token_purchase_failed', 'workspace_upgrade_clicked']);
const rechargeSeen = new Set();
export function trackRecharge(name, details = {}, dedupeKey) {
    if (!rechargeEvents.has(name) || !isBrowser || !isAllowed() || process.env.REACT_APP_NODE_ENV !== 'production' || typeof window.gtag !== 'function') return;
    const key = dedupeKey ? `${name}:${dedupeKey}` : null;
    try {
        if (key && (rechargeSeen.has(key) || (name === 'token_purchase_completed' && localStorage.getItem(`ob:conversion:${key}`)))) return;
        const params = { page_location: window.location.origin + '/pricing', page_referrer: '', page_title: 'OpenBeam' };
        for (const field of ['placement', 'package_id', 'currency', 'transaction_id']) if (typeof details[field] === 'string') params[field] = details[field].slice(0, 150);
        for (const field of ['token_quantity', 'value']) if (Number.isFinite(details[field])) params[field] = details[field];
        window.gtag('event', name, params);
        if (name === 'token_purchase_completed' && params.transaction_id && Number.isFinite(params.value)) window.gtag('event', 'purchase', { ...params, items: [{ item_id: params.package_id, item_name: 'Upload tokens', quantity: 1, price: params.value }] });
        if (key) {
            if (rechargeSeen.size >= 500) rechargeSeen.delete(rechargeSeen.values().next().value);
            rechargeSeen.add(key);
            if (name === 'token_purchase_completed') localStorage.setItem(`ob:conversion:${key}`, '1');
        }
    } catch { /* Analytics must not interrupt checkout. */ }
}
