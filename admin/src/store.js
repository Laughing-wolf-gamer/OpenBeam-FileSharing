import { configureStore } from '@reduxjs/toolkit';
import authSlice from './store-slice/auth-slice'
import dashboardSlice from './store-slice/dashboard-slice'
const store = configureStore({
	reducer:{
		auth:authSlice,
		dashboard:dashboardSlice

	}
})


export default store;