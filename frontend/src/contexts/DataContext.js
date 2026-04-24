import {
	createContext,
	useContext,
	useEffect,
	useMemo,
	useCallback
} from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { fetchLegalSettings } from '../store-slice/legal-slice';
import { fetchCookieConsentStatus, saveCookieConsent } from '../store-slice/cookie-slice';
import { fetchHomePageContent } from '../store-slice/homepage-slice';
import { createNewSubmission, fetchContactUsFormData } from '../store-slice/contact-management-slice';
import { fetchAllBlogs } from '../store-slice/blog-slice';

import logger from '../utils/logger.utils';

const DataContext = createContext(null);

export const DataContextProvider = ({ children }) => {
	const dispatch = useDispatch();

	const {
		legalSetting,
		blogs,
		contactUs,
		homePage,
		cookieConsent
	} = useSelector(state => ({
		legalSetting: state.legalSetting,
		blogs: state.blogs.blogs,
		contactUs: state.contactUs,
		homePage: state.homePage.HomePageContent,
		cookieConsent: state.cookieConsent
	}));

	const {
		isLoading,
		privacyPolicyMeta,
		privacyPolicySections,
		termsMeta,
		termsSections,
		cookiePolicy,
		seoSettings,
		aboutMeta,
		aboutSections,
		teamMembers,
		contactFormMeta
	} = legalSetting;

	const {
		ContactForm
	} = contactUs;
	const {
		saving,
		consent,
		version,
		preferences,
		withdrawProcessing,
		lastSaved
	} = cookieConsent;

	const featuredBlogs = useMemo(() => {
		if (!blogs) return [];
		return blogs
			.filter(b => b.isFeatured)
			.slice(0, 6);
	}, [blogs]);

	const loadCookieConcents = useCallback(async () => {
		try {
			await dispatch(fetchCookieConsentStatus()).unwrap();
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

	const handleSubmitContactQuery = useCallback(async (data) => {
		try {
			await dispatch(createNewSubmission(data)).unwrap();
		} catch (error) {
			logger.error("Failed to submit contact query:", error);
		}
	}, [dispatch]);

	useEffect(() => {
		const fetchAllData = async () => {
			try {
				await Promise.all([
					!privacyPolicyMeta && dispatch(fetchLegalSettings()),

					!consent && loadCookieConcents(),

					!homePage && dispatch(fetchHomePageContent()),

					!ContactForm && dispatch(fetchContactUsFormData()),

					(!blogs || blogs.length === 0) &&
						dispatch(fetchAllBlogs({ page: 1, limit: 6 }))
				]);
			} catch (error) {
				logger.error("Failed to fetch initial data:", error);
			}
		};

		fetchAllData();
	}, [
		dispatch,
		loadCookieConcents,
		privacyPolicyMeta,
		consent,
		homePage,
		ContactForm,
		blogs
	]);

	const value = useMemo(() => ({
		isLoading,
		aboutMeta,
		aboutSections,
		teamMembers,
		privacyPolicyMeta,
		privacyPolicySections,
		termsMeta,
		termsSections,
		cookiePolicy,
		saving,
		consent,
		version,
		preferences,
		withdrawProcessing,
		lastSaved,
		loadCookieConcents,
		saveCookieSettings,
		HomePageContent:homePage,
		contactFormMeta,
		ContactForm,
		handleSubmitContactQuery,
		featuredBlogs,
		seoSettings,
	}), [
		isLoading,
		aboutMeta,
		aboutSections,
		teamMembers,
		privacyPolicyMeta,
		privacyPolicySections,
		termsMeta,
		termsSections,
		cookiePolicy,
		saving,
		consent,
		version,
		preferences,
		withdrawProcessing,
		lastSaved,
		loadCookieConcents,
		saveCookieSettings,
		homePage,
		contactFormMeta,
		ContactForm,
		handleSubmitContactQuery,
		featuredBlogs,
		seoSettings
	]);

	return (
		<DataContext.Provider value={value}>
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