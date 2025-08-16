import { createContext, useContext, useEffect} from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchLegalSettings } from '../store-slice/legal-slice';
import logger from '../utils/logger.utils';
import { fetchCookieConsentStatus, saveCookieConsent } from '../store-slice/cookie-slice';
import { fetchHomePageContent } from '../store-slice/homepage-slice';
const DataContext = createContext(null);

export const DataContextProvider = ({ children }) => {
	const{
		isLoading,
		privacyPolicyMeta,
		privacyPolicySections,
		termsMeta,
		termsSections,
		cookiePolicy,

		aboutMeta,
		aboutSections,
		teamMembers,
	} = useSelector(state=> state.legalSetting);
	const { HomePageContent } = useSelector(state => state.homePage);
	const {
		saving,
		consent,
		version,
		preferences,
		withdrawProcessing,
		lastSaved
	} = useSelector(s => s.cookieConsent);
	const dispatch = useDispatch();
	const loadCookieConcents = async () => {
		try {
			await dispatch(fetchCookieConsentStatus()).unwrap();
		} catch (error) {
			logger.error("Failed to load cookie consent status:", error);
		}
	};
	const saveCookieSettings = async (cookieSettings,version) => {
		try {
			await dispatch(saveCookieConsent({ preferences: cookieSettings, version: version })).unwrap();
		} catch (error) {
			logger.error("Failed to save cookie consent status:", error);
		}
	};
	useEffect(()=>{
		dispatch(fetchLegalSettings());
		loadCookieConcents();
		dispatch(fetchHomePageContent()); 
	},[])
	return (
		<DataContext.Provider value={{
			isLoading,
			aboutMeta,
			aboutSections,
			teamMembers,

			privacyPolicyMeta,
			privacyPolicySections,
			termsMeta,
			termsSections,
			cookiePolicy,
			// cookie consent
			saving,
			consent,
			version,
			preferences,
			withdrawProcessing,
			lastSaved,


			loadCookieConcents,
			saveCookieSettings,

			// Home Page...
			HomePageContent,
		}}>
			{children}
		</DataContext.Provider>
	);
};

export const useData = () => {
	const context = useContext(DataContext);
	if (!context) {
		throw new Error("useData must be used within a DataContextProvider");
	}
	return context;
};
