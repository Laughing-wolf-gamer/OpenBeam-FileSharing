import { configureStore } from '@reduxjs/toolkit';
import authSlice from './store-slice/auth-slice'
import dashboardSlice from './store-slice/dashboard-slice'
import filesSlice from './store-slice/files-slice'
import settingSlice from './store-slice/settings-slice';

import homePageSlice from './store-slice/homepage-slice'
const store = configureStore({
	reducer:{
		auth:authSlice,
		dashboard:dashboardSlice,
		files:filesSlice,
		setting:settingSlice,
        homepage:homePageSlice
	}
})


export default store;