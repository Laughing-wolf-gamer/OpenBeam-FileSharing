import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axiosInstance from "../../utils/axiosInstance";
import { BASE_URL, headerConfig } from "../../config";
import logger from "../../utils/logger.utils";


const initialState = {
	isAuthenticated: false,
	isLoading:false,
	user: null,
	token: null,
	error: null,
	message: null
}
const setPending = (state) => {
	state.isLoading = true;
	state.error = null;
	state.message = null;
}
const setRejected = (state, action) => {
	logger.log('Error in auth slice:', action.payload);
	state.error = action.payload?.message;
	state.message = null;
	state.isLoading = false;
}
const setFulfilled = (state, action) => {
	state.isLoading = false;
	state.error = null;
	state.message = action.payload?.message;
	state.isAuthenticated = true
	state.user = action.payload.user
	state.token = action.payload.token
	const parseRememberMe = localStorage.getItem('remember-me')
	if(parseRememberMe  === 'true'){
		localStorage.setItem('token',action.payload.token)
	}else{
		sessionStorage.setItem('token',action.payload.token)
	}
}
const authSlice = createSlice({
	name: 'auth',
	initialState,
	reducers: {
		clearError: (state, action) => {
			state.error = null;
		},
		clearMessage: (state, action) => {
			state.message = null;
		},
		logOutUser:(state,action)=>{
			state.isAuthenticated = false;
			state.user = null;
			state.token = null;
			const parseRememberMe = localStorage.getItem('remember-me')
			if(parseRememberMe  === 'true'){
				localStorage.removeItem('token')
			}else{
				sessionStorage.removeItem('token')
			}
		}
	},
	extraReducers: (builder) => {
		builder.addCase(registerUser.pending, setPending)
		.addCase(registerUser.rejected, setRejected)
		.addCase(registerUser.fulfilled, setFulfilled)
		.addCase(loginUser.pending, setPending)
		.addCase(loginUser.rejected, setRejected)
		.addCase(loginUser.fulfilled, setFulfilled)
		.addCase(getUser.pending, setPending)
		.addCase(getUser.rejected, (state,action)=>{
			state.isLoading = false;
			state.isAuthenticated = false
			state.user = null;
			state.token = null;
			state.error = action.payload?.message || null;
			state.message = null;
			const parseRememberMe = localStorage.getItem('remember-me')
			if(parseRememberMe  === 'true'){
				localStorage.removeItem('token')
			}else{
				sessionStorage.removeItem('token')
			}
		})
		.addCase(getUser.fulfilled, (state,action) => {
			state.isLoading = false;
			state.isAuthenticated = true
			state.error = null;
			state.message = null;
			state.user = action.payload?.user ?? null;
		}).addCase(updateUser.pending, setPending)
		.addCase(updateUser.rejected, setRejected)
		.addCase(updateUser.fulfilled, setFulfilled)
		.addCase(updatePassword.pending, setPending)
		.addCase(updatePassword.rejected, setRejected)
		.addCase(updatePassword.fulfilled, (state,action) => {
			state.isLoading = false;
			state.error = null;
			state.message = action.payload?.message;
		})
		/* .addCase(logInWithTokenGithub.pending,setPending)
		.addCase(logInWithTokenGithub.rejected,setRejected)
		.addCase(logInWithTokenGithub.fulfilled,(state,action)=>{
			state.isLoading = false;
			state.error = null;
			logger.log('GitHub login successful:', action.payload);
			// state.token = action.payload?.token;
			state.message = action.payload?.message;
			state.user = action.payload?.user;
			state.isAuthenticated = true;
		}) */
		.addCase(logInWithGoogle.pending,setPending)
		.addCase(logInWithGoogle.rejected,setRejected)
		.addCase(logInWithGoogle.fulfilled,(state,action)=>{
			state.isLoading = false;
			state.error = null;
			state.isAuthenticated = true;
			state.user = action.payload?.user
		})
		.addCase(generateDropZoneId.pending, setPending)
		.addCase(generateDropZoneId.rejected, setRejected)
		.addCase(generateDropZoneId.fulfilled, (state, action) => {
			state.isLoading = false;
			state.error = null;
			state.message = action.payload?.message;
			if(state.user){
				state.user.qrCode = action.payload?.qrCodeImage || state.user.qrCode;
			}
		})
	},
});

export const registerUser = createAsyncThunk(
	'/authentication/register', // Action type
	async (data, { rejectWithValue }) => {
		try {
			const response = await axiosInstance.post(`/auth/register`, data);
			return response.data; // On success, return the response data (user details, token, etc.)
		} catch (error) {
			// If an error occurs, reject the action with error response data
			return rejectWithValue(error.response ? error.response.data : 'An error occurred');
		}
	}
);
export const loginUser = createAsyncThunk('/authentication/login', async (data,{rejectWithValue}) => {
	try {
		const response = await axiosInstance.post(`/auth/login`, data);
		return response.data
	} catch (error) {
		return rejectWithValue(error.response ? error.response.data : 'An error occurred');
	}
})


/* export const logInWithTokenGithub = createAsyncThunk('/authentication/github/me', async (_,{rejectWithValue}) => {
	try {
		const response = await axiosInstance.get(`/auth/github/me`);
		return response.data
	} catch (error) {
		return rejectWithValue(error.response ? error.response.data : 'An error occurred');
	}
}) */
export const logInWithGoogle = createAsyncThunk('/authentication/google/login', async (token,{rejectWithValue}) => {
	try {
		const parseRememberMe = localStorage.getItem('remember-me')
		if(parseRememberMe  === 'true'){
			localStorage.setItem('token', token);
		}else{
			sessionStorage.setItem('token', token);
		}
		const response = await axiosInstance.post(`/auth/google?token=${token}`);
		return response.data
	} catch (error) {
		return rejectWithValue(error.response ? error.response.data : 'An error occurred');
	}
})
export const getUser = createAsyncThunk('/authentication/get-user', async (_,{rejectWithValue}) => {
	try {
		const response = await axiosInstance.get(`/auth/get-user`);
		return response.data
	} catch (error) {
		return rejectWithValue(error.response ? error.response.data : 'An error occurred');
	}
})

export const updateUser = createAsyncThunk('/authentication/update-user', async (data,{rejectWithValue}) => {
	try {
		const response = await axiosInstance.put(`/auth/update-user`,data);
		return response.data
	} catch (error) {
		return rejectWithValue(error.response ? error.response.data : 'An error occurred');
	}
})

export const updatePassword = createAsyncThunk('/authentication/update-password', async (data,{rejectWithValue}) => {
	try {
		const response = await axiosInstance.put(`/auth/update-password`,data);
		return response.data
	} catch (error) {
		return rejectWithValue(error.response ? error.response.data : 'An error occurred');
	}
})
export const generateDropZoneId = createAsyncThunk('/authentication/generate-dropzone', async (_, { rejectWithValue }) => {
	try {
		const response = await axiosInstance.post(`/auth/generate-dropzone`);
		return response.data;
	} catch (error) {
		return rejectWithValue(error.response ? error.response.data : 'An error occurred');
	}
});
export const logOutbackend = createAsyncThunk('/authentication/logout', async (_,{rejectWithValue}) => {
	try {
		const response = await axiosInstance.get(`/auth/logout`,{
			credentials: 'include', // critical for cookies/session
		});
		return response.data
	} catch (error) {
		return rejectWithValue(error.response ? error.response.data : 'An error occurred');
	}
})
export const updateUserSettings = createAsyncThunk(
	'/authentication/update-user-settings', // Action type
	async (data, { rejectWithValue }) => {
		try {
			const response = await axiosInstance.put(`/auth/update-user-settings`, data);
			return response.data; // On success, return the response data
		} catch (error) {
			// If an error occurs, reject the action with error response data
			return rejectWithValue(error.response ? error.response.data : 'An error occurred');
		}
	});


export const {clearError,clearMessage,logOutUser} = authSlice.actions
export default authSlice.reducer