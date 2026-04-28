import { createContext, useCallback, useContext, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchCookieConsentStatus, saveCookieConsent } from "../store-slice/cookie-slice";
import logger from "../utils/logger.utils";


const cookieConsentContext = createContext(null);

export const CookieConsentProvider = ({ children }) => {
	const{
		loading,
		error,
		saving,
		consent,
		version,
		preferences,
		withdrawProcessing,
		lastSaved,
	} = useSelector((state)=> state.cookieConsent);
	const dispatch = useDispatch();
	const loadCookieConcents = useCallback(async () => {
		try {
			dispatch(fetchCookieConsentStatus());
		} catch (error) {
			logger.error("Failed to load cookie consent status:", error);
		}
	}, [dispatch]);
	const saveCookieSettings = useCallback(async (cookieSettings, version) => {
		try {
			await dispatch(saveCookieConsent({ preferences: cookieSettings, version })).unwrap();
		} catch (error) {
			logger.error("Failed to save cookie consent status:", error);
		}
	}, [dispatch]);
	const value = useMemo(() => ({
		loading,
		error,
		saving,
		consent,
		version,
		preferences,
		withdrawProcessing,
		lastSaved,
		loadCookieConcents,
		saveCookieSettings,
	}), [
		loading,
		error,
		saving,
		consent,
		version,
		preferences,
		withdrawProcessing,
		lastSaved,
		loadCookieConcents,
		saveCookieSettings
	]);
	return (
		<cookieConsentContext.Provider value={value}>
			{children}
		</cookieConsentContext.Provider>
	);
}

export const useCookieConsent = () => {
	const context = useContext(cookieConsentContext);
	if (!context) {
		throw new Error('useCookieConsent must be used within a CookieConsentProvider');
	}
	return context;
}