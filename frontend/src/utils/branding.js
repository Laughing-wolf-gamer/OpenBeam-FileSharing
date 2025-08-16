// Branding utilities: encode/decode brand config and apply CSS variables dynamically
// Brand config structure:
// {
//   primaryColor: string,
//   backgroundStart: string,
//   backgroundEnd: string,
//   textColor: string,
//   logoDataUrl?: string, // optional data URL for logo
//   backgroundImage?: string // optional data URL or URL
// }

// Encode brand config into a compact, URL-safe token.
// Strategy:
// 1. Omit values that match defaults.
// 2. Use short keys (p,s,e,t,l,i) for (primary,start,end,text,logo,image).
// 3. Strip leading '#' from colors (re-added on decode).
// 4. Base64URL (no padding) of the minimized JSON.
// Backward compatibility: decode also supports legacy (encodeURIComponent+base64) format.
export function encodeBrandConfig(cfg){
	try {
		const out = {};
		if(cfg.primaryColor && cfg.primaryColor !== DEFAULT_BRAND.primaryColor) out.p = cfg.primaryColor.replace(/^#/,'');
		if(cfg.backgroundStart && cfg.backgroundStart !== DEFAULT_BRAND.backgroundStart) out.s = cfg.backgroundStart.replace(/^#/,'');
		if(cfg.backgroundEnd && cfg.backgroundEnd !== DEFAULT_BRAND.backgroundEnd) out.e = cfg.backgroundEnd.replace(/^#/,'');
		if(cfg.textColor && cfg.textColor !== DEFAULT_BRAND.textColor) out.t = cfg.textColor.replace(/^#/,'');
		if(cfg.logoDataUrl) out.l = cfg.logoDataUrl; // Large – consider server persistence for further shortening
		if(cfg.backgroundImage) out.i = cfg.backgroundImage; // Large – same note
		const json = JSON.stringify(out);
		const b64 = btoa(json).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
		return b64;
	} catch(e){
		return '';
	}
}

export function decodeBrandConfig(str){
	if(!str) return null;
	// Try new base64url first
	const tryDecodeNew = () => {
		let b64 = str.replace(/-/g,'+').replace(/_/g,'/');
		while(b64.length % 4) b64 += '='; // pad
		const json = atob(b64);
		return JSON.parse(json);
	};
	const tryDecodeLegacy = () => {
		return JSON.parse(decodeURIComponent(atob(str)));
	};
	let raw;
	try { raw = tryDecodeNew(); } catch(e){
		try { raw = tryDecodeLegacy(); } catch(e2){ return null; }
	}
	if(!raw || typeof raw !== 'object') return null;
	// Detect short-key format vs full.
	if('p' in raw || 's' in raw || 'e' in raw || 't' in raw || 'l' in raw || 'i' in raw){
		return {
			primaryColor: raw.p ? addHash(raw.p) : DEFAULT_BRAND.primaryColor,
			backgroundStart: raw.s ? addHash(raw.s) : DEFAULT_BRAND.backgroundStart,
			backgroundEnd: raw.e ? addHash(raw.e) : DEFAULT_BRAND.backgroundEnd,
			textColor: raw.t ? addHash(raw.t) : DEFAULT_BRAND.textColor,
			logoDataUrl: raw.l,
			backgroundImage: raw.i
		};
	}
	return raw; // Legacy full object
}

function addHash(v){ return v.startsWith('#') ? v : `#${v}`; }

export function applyBrandConfig(cfg){
	if(!cfg) return;
	const root = document.documentElement;
	if(cfg.primaryColor) root.style.setProperty('--brand-primary', cfg.primaryColor);
	if(cfg.textColor) root.style.setProperty('--brand-text', cfg.textColor);
	if(cfg.backgroundStart && cfg.backgroundEnd){
		root.style.setProperty('--brand-bg-gradient', `linear-gradient(135deg, ${cfg.backgroundStart}, ${cfg.backgroundEnd})`);
	} else if(cfg.backgroundStart){
		root.style.setProperty('--brand-bg-gradient', cfg.backgroundStart);
	}
	if(cfg.logoDataUrl){
		root.style.setProperty('--brand-logo-url', `url(${cfg.logoDataUrl})`);
	}
	if(cfg.backgroundImage){
		root.style.setProperty('--brand-background-image', `url(${cfg.backgroundImage})`);
	}
}

export const DEFAULT_BRAND = {
	primaryColor:'#6366f1',
	backgroundStart:'#0f172a',
	backgroundEnd:'#1e293b',
	textColor:'#ffffff'
};
