import { configureStore } from '@reduxjs/toolkit';
import authSlice from './store-slice/auth-slice';
import uploadsSlice from './store-slice/upload-slice'
import settingSlice from './store-slice/setting-slice';
const store = configureStore({
	reducer:{
		auth:authSlice,
		uploads:uploadsSlice,
		setting:settingSlice
	}
})


export default store;