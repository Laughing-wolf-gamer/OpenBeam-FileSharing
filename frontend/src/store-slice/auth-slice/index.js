import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios"
import { BASE_URL, headerConfig } from "../../config";


const initialState = {
	isAuthenticated: false,
	isLoading:false,
	user: null,
	token: null,
	error: null,
	message: null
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
			// localStorage.removeItem('token');
		}
	},
	extraReducers: (builder) => {
		builder.addCase(registerUser.pending, (state, action) => {
			state.isLoading = true;
			state.isAuthenticated = false;
			state.user = null;
			state.token = null;
			state.error = null;
		})
		.addCase(registerUser.rejected, (state, action) => {
			console.log("Error Occurred: ",action.payload);
			state.error = action.payload?.message;
			state.isLoading = false;
		})
		.addCase(registerUser.fulfilled, (state,action) => {
			state.isLoading = false;
			state.error = null;
			state.isAuthenticated = true
			state.message = action.payload?.message;
			state.user = action.payload.user
			state.token = action.payload.token
			localStorage.setItem('token',action.payload.token)
		}).addCase(loginUser.pending, (state, action) => {
			state.isLoading = true;
			state.isAuthenticated = false;
			state.user = null;
			state.token = null;
			state.error = null;
		}).addCase(loginUser.rejected, (state, action) => {
			console.log("Error Occurred: ",action.payload);
			state.error = action.payload?.message;
			state.isLoading = false;
		}).addCase(loginUser.fulfilled, (state,action) => {
			state.isLoading = false;
			state.error = null;
			state.isAuthenticated = true
			state.message = action.payload?.message;
			state.user = action.payload.user
			state.token = action.payload.token
			const parseRememberMe = localStorage.getItem('remember-me')
			if(parseRememberMe  === 'true'){
				localStorage.setItem('token',action.payload.token)
			}else{
				sessionStorage.setItem('token',action.payload.token)
			}
		}).addCase(getUser.pending, (state, action) => {
			state.isLoading = true;
			state.isAuthenticated = false;
			state.user = null;
			state.token = null;
			state.error = null;
		}).addCase(getUser.rejected, (state, action) => {
			state.isLoading = false;
			console.log("Error Occurred: ",action.payload);
			state.error = action.payload?.message;
		}).addCase(getUser.fulfilled, (state,action) => {
			state.isLoading = false;
			state.isAuthenticated = true
			state.error = null;
			// state.message = action.payload?.message;
			state.user = action.payload.user
		}).addCase(updateUser.pending, (state) => {
			state.isLoading = true;
			state.isAuthenticated = false;
			state.user = null;
			state.error = null;
		}).addCase(updateUser.rejected, (state, action) => {
			console.log("Error Occurred: ",action.payload);
			state.error = action.payload?.message;
			state.isLoading = false;
		}).addCase(updateUser.fulfilled, (state,action) => {
			state.isLoading = false;
			state.error = null;
			state.isAuthenticated = true
			state.message = action.payload?.message;
			state.user = action.payload?.user
			const parseRememberMe = localStorage.getItem('remember-me')
			if(parseRememberMe  === 'true'){
				localStorage.setItem('token')
			}else{
				sessionStorage.setItem('token')
			}
		}).addCase(updatePassword.pending, (state, action) => {
			state.isLoading = true;
			state.error = null;
		}).addCase(updatePassword.rejected, (state, action) => {
			state.isLoading = false;
			state.error = action.payload?.message;
		}).addCase(updatePassword.fulfilled, (state,action) => {
			state.isLoading = false;
			state.error = null;
			state.message = action.payload?.message;
		}).addCase(logInGithub.pending,(state)=>{
			state.isLoading = true;
			state.error = null;
		}).addCase(logInGithub.rejected,(state,action)=>{
			state.isLoading = false;
			state.error = action.payload?.message;
		}).addCase(logInGithub.fulfilled,(state,action)=>{
			state.isLoading = false;
			state.error = null;
			console.log("logInGithub",action.payload);
			// state.message = action.payload?.message;
			// state.user = action.payload?.user
		}).addCase(getUserGithub.pending,(state)=>{
			state.isLoading = true;
			state.error = null;
		}).addCase(getUserGithub.rejected,(state,action)=>{
			state.isLoading = false;
			state.error = action.payload?.message;
		}).addCase(getUserGithub.fulfilled,(state,action)=>{
			state.isLoading = false;
			state.error = null;
			state.isAuthenticated = action.payload?.success
			state.message = action.payload?.message;
			state.user = action.payload?.user
		})
	},
});

export const registerUser = createAsyncThunk(
	'/authentication/register', // Action type
	async (data, { rejectWithValue }) => {
		try {
			const response = await axios.post(`${BASE_URL}/auth/register`, data);
			return response.data; // On success, return the response data (user details, token, etc.)
		} catch (error) {
			// If an error occurs, reject the action with error response data
			return rejectWithValue(error.response ? error.response.data : 'An error occurred');
		}
	}
);
export const loginUser = createAsyncThunk('/authentication/login', async (data,{rejectWithValue}) => {
	try {
		const response = await axios.post(`${BASE_URL}/auth/login`, data);
		return response.data
	} catch (error) {
		return rejectWithValue(error.response.data || 'An error occurred');
	}
})

export const logInGithub = createAsyncThunk('/authentication/github/login', async (data,{rejectWithValue}) => {
	try {
		const response = await axios.post(`${BASE_URL}/auth/github`, data);
		return response.data
	} catch (error) {
		return rejectWithValue(error.response.data || 'An error occurred');
	}
})

export const getUser = createAsyncThunk('/authentication/get-user', async (_,{rejectWithValue}) => {
	try {
		console.log("headerConfig: ",headerConfig());
		const response = await axios.get(`${BASE_URL}/auth/get-user`,headerConfig());
		return response.data
	} catch (error) {
		return rejectWithValue(error.response.data || 'An error occurred');
	}
})
export const getUserGithub = createAsyncThunk('/authentication/github/get-user', async (_,{rejectWithValue}) => {
	try {
		const response = await axios.get(`${BASE_URL}/auth/github/get-user`,{
			credentials: 'include', // critical for cookies/session
		});
		return response.data
	} catch (error) {
		return rejectWithValue(error.response.data || 'An error occurred');
	}
})

export const updateUser = createAsyncThunk('/authentication/update-user', async (data,{rejectWithValue}) => {
	try {
		const response = await axios.put(`${BASE_URL}/auth/update-user`,data,headerConfig());
		return response.data
	} catch (error) {
		return rejectWithValue(error.response.data || 'An error occurred');
	}
})

export const updatePassword = createAsyncThunk('/authentication/update-password', async (data,{rejectWithValue}) => {
	try {
		const response = await axios.put(`${BASE_URL}/auth/update-password`,data,headerConfig());
		return response.data
	} catch (error) {
		return rejectWithValue(error.response.data || 'An error occurred');
	}
})
export const logOutbackend = createAsyncThunk('/authentication/logout', async (_,{rejectWithValue}) => {
	try {
		const response = await axios.get(`${BASE_URL}/auth/logout`,{
			credentials: 'include', // critical for cookies/session
		});
		return response.data
	} catch (error) {
		return rejectWithValue(error.response.data || 'An error occurred');
	}
})


export const {clearError,clearMessage,logOutUser} = authSlice.actions
export default authSlice.reducer