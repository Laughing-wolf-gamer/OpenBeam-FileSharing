import crypto from 'crypto';
import CookieConsent from '../models/cookieConsent.model.js';
import LegalSettings from '../models/legal.modal.js';

// We no longer derive visitor id from IP / UA or cookies; we rely on a client-provided anonymous id.
// Client should store a stable random id in localStorage and send it via 'x-anon-id' header.
// Fallback: generate ephemeral id per request (won't persist) if header absent.

function hashIp(ip) {
	if(!ip) return undefined;
	return crypto.createHash('sha256').update(ip).digest('hex');
}

function resolveVisitorId(req){
	let vid = req.headers['x-anon-id'];
	if(typeof vid !== 'string' || !vid.trim()){
		// ephemeral fallback (not persisted client side)
		vid = (crypto.randomUUID ? crypto.randomUUID() : crypto.randomBytes(16).toString('hex'));
	}
	return vid;
}

export const getCookieCategories = async (req,res) => {
	const legal = await LegalSettings.findOne({}).select('cookiePolicy.categories cookiePolicy.version').lean();
	if(!legal || !legal.cookiePolicy){
		return res.status(404).json({ success:false, message:'Cookie policy not configured'});
	}
	res.json({ success:true, version: legal.cookiePolicy.version, categories: legal.cookiePolicy.categories.map(c => ({
		name: c.name,
		required: c.required,
		enabled: c.enabled,
	})) });
};

export const getConsentStatus = async (req,res) => {
	const userId = req.user?.id;
	const visitorId = resolveVisitorId(req);
	console.log('Resolving consent for userId:', userId, 'visitorId:', visitorId);
	const legal = await LegalSettings.findOne({}).select('cookiePolicy.version').lean();
	const version = legal?.cookiePolicy?.version || '';
	let consent;
	if(userId){
		consent = await CookieConsent.findOne({ userId, version });
	}
	if(!consent){
		consent = await CookieConsent.findOne({ visitorId, version });
	}
	if(!consent){
		return res.json({ success:true, consent: null, version });
	}
	res.status(200).json({ success:true, consent: {
		preferences: Object.fromEntries(consent.preferences || []),
		acceptedAt: consent.acceptedAt,
		lastUpdatedAt: consent.lastUpdatedAt,
		version: consent.version,
		withdrawn: consent.withdrawn,
	}});
};

export const saveOrUpdateConsent = async (req,res) => {
	const { preferences, version } = req.body;
	if(!preferences || typeof preferences !== 'object'){
		return res.status(400).json({ success:false, message:'preferences object required'});
	}
	const legal = await LegalSettings.findOne({}).select('cookiePolicy.version cookiePolicy.categories').lean();
	const activeVersion = version || legal?.cookiePolicy?.version || '';
	const allowedCategories = new Set((legal?.cookiePolicy?.categories||[]).map(c=> c.name));
	// sanitize preferences
	const cleaned = {};
	for(const [k,v] of Object.entries(preferences)){
		if(allowedCategories.has(k)) cleaned[k] = !!v;
	}
	const userId = req.user?.id;
	const visitorId = resolveVisitorId(req);
	const filter = userId ? { userId, version: activeVersion } : { visitorId, version: activeVersion };
	let doc = await CookieConsent.findOne(filter);
	const now = new Date();
	if(!doc){
		doc = new CookieConsent({ ...filter, preferences: cleaned, acceptedAt: now, lastUpdatedAt: now, version: activeVersion, ipHash: hashIp(req.ip), userAgent: req.headers['user-agent']});
	} else {
		doc.preferences = cleaned;
		doc.lastUpdatedAt = now;
		doc.withdrawn = false;
	}
	const updateddoc = await doc.save();
	console.log('Saving consent for userId:', userId, 'visitorId:', visitorId, updateddoc);
	res.json({ success:true, consent: {
		preferences: Object.fromEntries(updateddoc.preferences||[]),
		acceptedAt: updateddoc.acceptedAt,
		lastUpdatedAt: updateddoc.lastUpdatedAt,
		version: updateddoc.version,
		withdrawn: updateddoc.withdrawn,
	}});
};

export const withdrawConsent = async (req,res) => {
	const { version } = req.body;
	const legal = await LegalSettings.findOne({}).select('cookiePolicy.version').lean();
	const activeVersion = version || legal?.cookiePolicy?.version || '';
	const userId = req.user?.id;
	const visitorId = resolveVisitorId(req);
	const filter = userId ? { userId, version: activeVersion } : { visitorId, version: activeVersion };
	const doc = await CookieConsent.findOne(filter);
	if(!doc){
		return res.status(404).json({ success:false, message:'Consent record not found'});
	}
	doc.withdrawn = true;
	doc.lastUpdatedAt = new Date();
	await doc.save();
	res.json({ success:true });
};
