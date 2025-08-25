import { createContext, useContext, useEffect, useState} from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchLegalSettings } from '../store-slice/legal-slice';
import logger from '../utils/logger.utils';
import { fetchCookieConsentStatus, saveCookieConsent } from '../store-slice/cookie-slice';
import { fetchHomePageContent } from '../store-slice/homepage-slice';
import { createNewSubmission, fetchContactUsFormData } from '../store-slice/contact-management-slice';
import { fetchAllBlogs } from '../store-slice/blog-slice';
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
		contactFormMeta,
	} = useSelector(state=> state.legalSetting);
	const {
		blogs,
	} = useSelector(state => state.blogs);
	const [featuredBlogs, setFeaturedBlogs] = useState([]);
	const { ContactForm } = useSelector(state => state.contactUs);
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
	const handleSubmitContactQuery = async (data) => {
		try {
			await dispatch(createNewSubmission(data)).unwrap();
		} catch (error) {
			logger.error("Failed to submit contact query:", error);
		}
	}
	useEffect(()=>{
		if(blogs){
			setFeaturedBlogs(blogs.filter(b => b.isFeatured).slice(0, 6));
		}
	},[blogs])
	/* useEffect(()=>{
		dispatch(fetchLegalSettings());
		loadCookieConcents();
		dispatch(fetchHomePageContent());
		dispatch(fetchContactUsFormData());
		dispatch(fetchAllBlogs({ page: 1, limit: 6}));
	},[]) */
	useEffect(() => {
		const fetchAllData = async () => {
			try {
				await Promise.all([
					dispatch(fetchLegalSettings()),
					loadCookieConcents(),
					dispatch(fetchHomePageContent()),
					dispatch(fetchContactUsFormData()),
					dispatch(fetchAllBlogs({ page: 1, limit: 6 }))
				]);
			} catch (error) {
				logger.error("Failed to fetch initial data:", error);
			}
		};

		// Only fetch if not already loaded
		if (!privacyPolicyMeta || !aboutMeta || !HomePageContent || !blogs || !ContactForm) {
			fetchAllData();
		}
		// eslint-disable-next-line
	}, []);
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

			// contact page...
			contactFormMeta,
			ContactForm,
			handleSubmitContactQuery,


			featuredBlogs,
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
