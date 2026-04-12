import { configureStore } from '@reduxjs/toolkit';
import authSlice from './store-slice/auth-slice';
import uploadsSlice from './store-slice/upload-slice'
import settingSlice from './store-slice/setting-slice';
import homePageSlice from './store-slice/homepage-slice';
import legalSlice from './store-slice/legal-slice';
import contactManagementSlice from './store-slice/contact-management-slice';
import cookieConsentSlice from './store-slice/cookie-slice';
import blogSlice from './store-slice/blog-slice';
import brandingSlice from './store-slice/branding-slice';
import pricingSlice from './store-slice/pricing-slice';
import updatesSlice from './store-slice/update-slice';
import feedbackListener from './store/clearFeedbackMiddleware';
import toastsSlice from './store-slice/toast-slice';
const store = configureStore({
	reducer:{
		auth:authSlice,
		uploads:uploadsSlice,
		setting:settingSlice,
        homePage:homePageSlice,
        contactUs:contactManagementSlice,
        legalSetting:legalSlice,
		cookieConsent:cookieConsentSlice,
		blogs:blogSlice,
		branding:brandingSlice,
		pricing:pricingSlice,
		updates:updatesSlice,
		// toasts: toastsSlice, // added
	},
	// middleware: (getDefault) => getDefault().concat(feedbackListener.middleware),
})


export default store;