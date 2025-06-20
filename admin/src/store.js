import { configureStore } from '@reduxjs/toolkit';
import authSlice from './store-slice/auth-slice'
import dashboardSlice from './store-slice/dashboard-slice'
import filesSlice from './store-slice/files-slice'
import settingSlice from './store-slice/settings-slice';
const store = configureStore({
	reducer:{
		auth:authSlice,
		dashboard:dashboardSlice,
		files:filesSlice,
		setting:settingSlice
	}
})


export default store;