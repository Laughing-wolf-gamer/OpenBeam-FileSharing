import { configureStore } from '@reduxjs/toolkit';
import authSlice from './auth-slice'
import uploadSlice from './upload-slice'
const store = configureStore({
	reducer:{
		auth:authSlice,
        upload:uploadSlice,
	}
})


export default store;