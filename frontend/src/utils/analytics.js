import axiosInstance from './axiosInstance';
import { getHash, getPathname, getSearch, isBrowser } from './browser';
import logger from './logger.utils';

let consentPreferences = {};
let consentVersion = null;
let queue = [];
let flushing = false;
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
	const dynamic = Object.entries(consentPreferences).some(([k,v])=> v && (/analytic|stat/i.test(k)) );
	if(dynamic) return true;
	// If there are no preference keys yet (object empty) we skip (waiting for user action)
	if(Object.keys(consentPreferences).length === 0) return false;
	return false;
}

async function flush(){
	if(flushing) return;
	if(!queue.length) return;
	flushing = true;
	const batch = queue.splice(0,25);
	for(const evt of batch){
		try {
			await axiosInstance.post('/analytics/event', evt, { withCredentials:true });
			logger.log("[analytics] event sent", evt);
		} catch (e){
			// requeue once (simple retry)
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
	queue.push({ event, path: getPathname(), meta: data });
	// Flush aggressively for low volume to help debugging
	if(queue.length === 1) setTimeout(()=>flush(), 800);
	else if(queue.length >= 5) flush();
}

// Automatic pageview tracking (SPA route changes handled outside via hook)
export function trackPageView(meta={}){
	const fullPath = getPathname() + getSearch() + getHash();
	track('pageview', { fullPath, title: document.title, ...meta });
}

// Click helper
export function trackClick(name, extra){
  	track('click', { name, ...extra });
}

// Initialize delegated click tracking using data-analytics-* attributes
export function initGlobalClickTracking(){
	if(clickTrackingInitialized) return;
	const handler = (e)=>{
		const el = e.target.closest('[data-analytics-click]');
		if(!el) return;
		const name = el.getAttribute('data-analytics-click') || el.tagName;
		// Build metadata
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
	document.addEventListener('click', handler, true); // capture to catch early
	clickTrackingInitialized = true;
}
export const event = ({ action, params }) => {
	if(!isBrowser) return; 
  	window.gtag("event", action, params);
};

// Expose manual flush (e.g., before unload)
export function flushNow(){ flush(); }

if(isBrowser) {
	window.addEventListener('beforeunload', ()=>{ flushNow(); });
}
