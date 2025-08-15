import { configureStore } from '@reduxjs/toolkit';
import authSlice from './store-slice/auth-slice';
import uploadsSlice from './store-slice/upload-slice'
import settingSlice from './store-slice/setting-slice';
import homePageSlice from './store-slice/homepage-slice';
import legalSlice from './store-slice/legal-slice';
import contactManagementSlice from './store-slice/contact-management-slice';
import cookieConsentSlice from './store-slice/cookie-slice';
const store = configureStore({
	reducer:{
		auth:authSlice,
		uploads:uploadsSlice,
		setting:settingSlice,
        homePage:homePageSlice,
        contactUs:contactManagementSlice,
        legalSetting:legalSlice,
		cookieConsent:cookieConsentSlice
	}
})


export default store;