import {
	createContext,
	useContext,
	useEffect,
	useMemo,
	useCallback
} from "react";

import { useDispatch, useSelector, shallowEqual } from "react-redux";
import { useLocation } from "react-router-dom";
import { useToast } from "../hooks/use-toast";

import { fetchLegalSettings } from "../store-slice/legal-slice";
import {
	fetchCookieConsentStatus,
	saveCookieConsent
} from "../store-slice/cookie-slice";

import {
	createNewSubmission,
	fetchContactUsFormData
} from "../store-slice/contact-management-slice";

import { fetchAllBlogs } from "../store-slice/blog-slice";
import {
	clearError,
	clearMessage,
	fetchFullSettings,
	subscribeToNewsLetter
} from "../store-slice/setting-slice";

import logger from "../utils/logger.utils";

const DataContext = createContext(null);

export const DataContextProvider = ({ children }) => {
	const dispatch = useDispatch();
	const location = useLocation();
	const { toast } = useToast();

	const pathname = location.pathname;

	const shouldLoadBlogData =
		pathname === "/" ||
		pathname.startsWith("/blog");

	const shouldLoadLegalData =
		['/upload', '/folder-upload', '/blog', '/faq', '/contact'].includes(pathname) ||
        pathname.startsWith("/privacy-policy") ||
		pathname.startsWith("/terms-of-service") ||
		pathname.startsWith("/about");

	const shouldLoadContactData = pathname.startsWith("/contact") || pathname.startsWith('/share') || pathname.startsWith("/download");
	const {
		legalSetting,
		blogs,
		contactUs,
		cookieConsent,
		Setting,
		hasLoaded,
		isSubscribing,
		isLoading,
		error,
		message
	} = useSelector(
		(state) => ({
			legalSetting: state.legalSetting,
			blogs: state.blogs.blogs,
			contactUs: state.contactUs,
			cookieConsent: state.cookieConsent,
			Setting: state.setting.Setting,
			hasLoaded: state.setting.hasLoaded,
			isSubscribing: state.setting.isSubscribing,
			isLoading: state.setting.isLoading,
			error: state.setting.error,
			message: state.setting.message
		}),
		shallowEqual
	);

	const featuredBlogs = useMemo(() => {
		if (!blogs?.length) return [];

		return blogs
			.filter((b) => b.isFeatured)
			.slice(0, 6);
	}, [blogs]);
	const authFlags = useMemo(
		() => Setting?.authSettings || {},
		[Setting]
	);
	logger.debug("auth Flgas: ",authFlags);

	/* ---------------- Cookie ---------------- */

	const loadCookieConsent = useCallback(async () => {
		try {
			await dispatch(
				fetchCookieConsentStatus()
			).unwrap();
		} catch (error) {
			logger.error(error);
		}
	}, [dispatch]);

	const saveCookieSettings = useCallback(
		async (preferences, version) => {
			try {
				await dispatch(
					saveCookieConsent({
						preferences,
						version
					})
				).unwrap();
			} catch (error) {
				logger.error(error);
			}
		},
		[dispatch]
	);

	/* ---------------- Contact ---------------- */

	const handleSubmitContactQuery = useCallback(
		async (data) => {
			try {
				await dispatch(
					createNewSubmission(data)
				).unwrap();
			} catch (error) {
				logger.error(error);
			}
		},
		[dispatch]
	);

	const subscribeToNewsletter = useCallback(
		(email) => {
			dispatch(subscribeToNewsLetter(email));
		},
		[dispatch]
	);

	/* ---------------- Settings ---------------- */

	useEffect(() => {
		dispatch(fetchFullSettings());
	}, [dispatch]);

	

	/* ---------------- Legal ---------------- */

	useEffect(() => {
		if (shouldLoadLegalData) {
			dispatch(fetchLegalSettings());
		}
	}, [dispatch, shouldLoadLegalData]);

	/* ---------------- Blogs ---------------- */

	useEffect(() => {
		if (
			shouldLoadBlogData &&
			(!blogs || blogs.length === 0)
		) {
			dispatch(
				fetchAllBlogs({
					page: 1,
					limit: 6
				})
			);
		}
	}, [
		dispatch,
		shouldLoadBlogData,
		blogs
	]);

	useEffect(() => {
		if (
			shouldLoadContactData && !contactUs?.ContactForm
		) {
			dispatch(fetchContactUsFormData());
		}
	}, [
		dispatch,
		shouldLoadContactData,
		contactUs?.ContactForm,
	]);

	useEffect(() => {
		if (!cookieConsent?.consent) {
			loadCookieConsent();
		}
	}, [
		loadCookieConsent,
		cookieConsent?.consent
	]);

	const value = useMemo(
		() => ({
			featuredBlogs,

			loadCookieConsent,
			saveCookieSettings,
			handleSubmitContactQuery,
			subscribeToNewsletter,

			legalSetting,
			contactUs,
			cookieConsent,
			Setting,
			authFlags,
			isLoading,
			isSubscribing,
			hasLoaded,
			error,
			message
		}),
		[
			featuredBlogs,
			loadCookieConsent,
			saveCookieSettings,
			handleSubmitContactQuery,
			subscribeToNewsletter,
			legalSetting,
			contactUs,
			cookieConsent,
			Setting,
			authFlags,
			isLoading,
			isSubscribing,
			hasLoaded,
			error,
			message
		]
	);

	return (
		<DataContext.Provider value={value}>
			{children}
		</DataContext.Provider>
	);
};

export const useData = () => {
	const context = useContext(DataContext);

	if (!context) {
		throw new Error(
			"useData must be used within DataContextProvider"
		);
	}

	return context;
};