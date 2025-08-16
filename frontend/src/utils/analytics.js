// Lightweight analytics dispatcher respecting cookie consent preferences
// Events: pageview, click, custom
import axiosInstance from './axiosInstance';
import logger from './logger.utils';

let consentPreferences = {}; // updated externally (plain object of category=>bool)
let consentVersion = null;
let queue = [];
let flushing = false;

export function updateConsentForAnalytics(prefs, version){ 
	// Normalize possible Map / entries array -> plain object
	if(prefs instanceof Map){
		consentPreferences = Object.fromEntries(prefs.entries());
	} else if(Array.isArray(prefs)) { // entries style
		consentPreferences = Object.fromEntries(prefs);
	} else {
		consentPreferences = { ...(prefs||{}) };
	}
	consentVersion = version || null;
}

function isAllowed(){
	// Assume categories: necessary, analytics, marketing etc. Only send if analytics true (or absent -> treat false)
	// Accept if explicit analytics true OR any key containing 'analytic' or 'stat' true.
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
		if(process.env.NODE_ENV !== 'production') logger.debug('[analytics] blocked (consent missing) event:', event);
		return;
	}
	queue.push({ event, path: window.location.pathname, meta: data });
	// Flush aggressively for low volume to help debugging
	if(queue.length === 1) setTimeout(()=>flush(), 800);
	else if(queue.length >= 5) flush();
}

// Automatic pageview tracking (SPA route changes handled outside via hook)
export function trackPageView(meta={}){
	const fullPath = window.location.pathname + window.location.search + window.location.hash;
	track('pageview', { fullPath, title: document.title, ...meta });
}

// Click helper
export function trackClick(name, extra){
  	track('click', { name, ...extra });
}

// Expose manual flush (e.g., before unload)
export function flushNow(){ flush(); }

window.addEventListener('beforeunload', ()=>{ flushNow(); });
