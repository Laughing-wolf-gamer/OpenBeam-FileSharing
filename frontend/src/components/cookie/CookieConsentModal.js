import React, { useState, useEffect } from 'react';
import { useData } from '../../contexts/DataContext';
import { Link } from 'react-router-dom';
import logger from '../../utils/logger.utils';
import { trackSystem } from '../../utils/analytics';

// Non-blocking floating consent panel at bottom-left (maintain .js extension)
export default function CookieConsentModal(){
	const { consent, preferences, cookiePolicy, saveCookieSettings } = useData();
	const [visible, setVisible] = useState(false);
	const [expanded, setExpanded] = useState(false);
	const [localPrefs, setLocalPrefs] = useState({});

	const hasDecision = preferences && Object.keys(preferences).length > 0;

	useEffect(()=>{
		if(cookiePolicy){
			const base = {}; cookiePolicy.categories.forEach(c=>{ base[c.name] = c.required ? true : (preferences?.[c.name] ?? c.enabled); });
			setLocalPrefs(base);
		}
	},[cookiePolicy, preferences]);

	useEffect(()=>{
		if(!cookiePolicy){ setVisible(false); return; }
		// No decision yet -> show
		if(!consent || !hasDecision){ setVisible(true); return; }
		const categories = cookiePolicy.categories || [];
		const requiredCats = categories.filter(c=> c.required);
		const optionalCats = categories.filter(c=> !c.required);
		const acceptedOptional = optionalCats.filter(c=> preferences?.[c.name]);
		const allOptionalAccepted = optionalCats.length > 0 && acceptedOptional.length === optionalCats.length;
		const anyOptionalAccepted = acceptedOptional.length > 0;
		const hasRequired = requiredCats.length > 0;
		const onlyRequiredAccepted = hasRequired && !anyOptionalAccepted; // user kept only required
		const noRequiredAllRejected = !hasRequired && !anyOptionalAccepted; // user rejected every category

		// Rule 1: all accepted => never show again
		if(allOptionalAccepted){ setVisible(false); return; }
		// Rule 2: user rejected all (and there are no required) => show every reload
		if(noRequiredAllRejected){ setVisible(true); return; }
		// Rule 3: only required accepted => show once every 2 days
		if(onlyRequiredAccepted){
			const LS_KEY = 'cookieConsentModalLastShown';
			const now = Date.now();
			const last = parseInt(localStorage.getItem(LS_KEY)||'0',10) || 0;
			const TWO_DAYS = 2 * 24 * 60 * 60 * 1000;
			if(now - last > TWO_DAYS){
				setVisible(true);
			} else {
				setVisible(false);
			}
			return;
		}
		// Default: hide
		setVisible(false);
	},[consent, hasDecision, cookiePolicy, preferences]);

	// Record last shown timestamp when becoming visible
	useEffect(()=>{
		if(visible){
			try { localStorage.setItem('cookieConsentModalLastShown', Date.now().toString()); } catch(e){}
		}
	},[visible]);
	const togglePref = (name)=>{
		if(cookiePolicy?.categories.find(c=> c.name === name)?.required) return;
		setLocalPrefs(p=> ({ ...p, [name]: !p[name] }));
	};
	const acceptAll = ()=>{
		if(!cookiePolicy) return; 
		const all = {}; 
		cookiePolicy.categories.forEach(c=> all[c.name] = true);
		setLocalPrefs(all); 
		// trackSystem('consent.accept_all', { version: cookiePolicy.version });
		save(all); 
	};
	const essentialOnly = ()=>{
		if(!cookiePolicy) return; 
		const req = {}; 
		cookiePolicy.categories.forEach(c=> req[c.name] = !!c.required); 
		logger.log("[analytics] consent event tracked",);
		setLocalPrefs(req); 
		// trackSystem('consent.essential_only', { version: cookiePolicy.version });
		save(req); 
	};
	const save = async (currentPrefs)=>{
		if(!cookiePolicy) return; 
		// Allow caller to omit prefs (e.g. Save button) -> fall back to current localPrefs state
		const prefsToSave = currentPrefs || localPrefs;
		if(!prefsToSave || typeof prefsToSave !== 'object' || !Object.keys(prefsToSave).length){
			logger.warn('[cookie-consent] No preferences to save');
			return;
		}
		// trackSystem('consent.save', { version: cookiePolicy.version, categories: Object.keys(prefsToSave), enabled: Object.entries(prefsToSave).filter(([_,v])=>v).map(([k])=>k) });
		await saveCookieSettings(prefsToSave, cookiePolicy.version); 
		setVisible(false); 
	};
	if(!visible) return null;
	return (
		<div className="fixed bottom-4 left-4 z-50 w-[min(380px,92vw)] pointer-events-auto">
			<div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 shadow-xl rounded-xl overflow-hidden text-gray-800 dark:text-gray-200">
				<div className="px-4 py-3">
					<p className="text-sm font-semibold mb-1">Your Privacy Choices</p>
					<p className="text-[11px] leading-relaxed text-gray-600 dark:text-gray-400">We use cookies to improve your experience. You can adjust categories below or later in settings.</p>
					<div className="mt-2 flex flex-wrap gap-2 text-[10px] text-primary-600 dark:text-primary-400">
						<Link to="/privacy" className="hover:underline">Privacy Policy</Link>
						<span>•</span>
						<Link to="/cookies" className="hover:underline">Cookie Policy</Link>
					</div>
				</div>
				{expanded && (
					<div className="px-4 pb-3 space-y-2 max-h-48 overflow-auto custom-scrollbar">
						{cookiePolicy?.categories.map(cat=>{
							const enabled = localPrefs[cat.name];
							return (
								<div key={cat._id} className="flex items-start justify-between gap-3 border border-gray-100 dark:border-gray-700 rounded-lg p-2">
									<div className="flex-1">
										<p className="text-xs font-medium flex items-center gap-1">{cat.name}{cat.required && <span className="px-1.5 py-0.5 bg-gray-200 dark:bg-gray-700 rounded-full text-[9px] font-normal">Req</span>}</p>
										<p className="text-[10px] text-gray-500 dark:text-gray-400 line-clamp-3">{cat.description}</p>
									</div>
									<button
										onClick={()=> togglePref(cat.name)}
										disabled={cat.required}
										className={`relative inline-flex h-4 w-8 flex-shrink-0 cursor-pointer rounded-full transition-colors duration-200 focus:outline-none ring-1 ring-inset ring-transparent ${enabled ? 'bg-primary-600' : 'bg-gray-300 dark:bg-gray-700'} ${cat.required ? 'opacity-50 cursor-not-allowed' : ''}`}
									>
										<span className={`pointer-events-none inline-block h-3 w-3 transform rounded-full bg-white shadow transition duration-200 ${enabled ? 'translate-x-4' : 'translate-x-0'}`} />
									</button>
								</div>
							);
						})}
					</div>
				)}
				<div className="px-4 py-3 border-t border-gray-200 dark:border-gray-700 flex flex-wrap gap-2 items-center">
					<button onClick={acceptAll} className="px-3 py-1.5 bg-primary-600 hover:bg-primary-700 text-white text-xs font-medium rounded-md">Accept All</button>
					<button onClick={essentialOnly} className="px-3 py-1.5 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-200 text-xs font-medium rounded-md">Essential Only</button>
					<button onClick={()=> setExpanded(e=> !e)} className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium rounded-md">{expanded ? 'Hide' : 'Customize'}</button>
					<button onClick={save} className="ml-auto px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white text-xs font-medium rounded-md">Save</button>
				</div>
			</div>
		</div>
	);
}
