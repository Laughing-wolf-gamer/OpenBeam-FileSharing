import { configureStore } from '@reduxjs/toolkit';
import authSlice from './store-slice/auth-slice';
import uploadsSlice from './store-slice/upload-slice'
const store = configureStore({
	reducer:{
		auth:authSlice,
		uploads:uploadsSlice
	}
})


export default store;