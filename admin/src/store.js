import { configureStore } from '@reduxjs/toolkit';
import authSlice from './store-slice/auth-slice'
import dashboardSlice from './store-slice/dashboard-slice'
import filesSlice from './store-slice/files-slice'
const store = configureStore({
	reducer:{
		auth:authSlice,
		dashboard:dashboardSlice,
		files:filesSlice,

	}
})


export default store;