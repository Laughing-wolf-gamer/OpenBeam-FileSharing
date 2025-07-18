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
const setPending = (state) => {
	state.isLoading = true;
	state.error = null;
	state.message = null;
}
const setRejected = (state, action) => {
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
		.addCase(getUser.rejected, setRejected)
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
		.addCase(logInWithTokenGithub.pending,setPending)
		.addCase(logInWithTokenGithub.rejected,setRejected)
		.addCase(logInWithTokenGithub.fulfilled,(state,action)=>{
			state.isLoading = false;
			state.error = null;
			console.log("logInGithub",action.payload);
			state.isAuthenticated = true;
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


export const logInWithTokenGithub = createAsyncThunk('/authentication/github/me', async (token,{rejectWithValue}) => {
	try {
		const parseRememberMe = localStorage.getItem('remember-me')
		if(parseRememberMe  === 'true'){
			localStorage.setItem('token', token);
		}else{
			sessionStorage.setItem('token', token);
		}
		const response = await axios.get(`${BASE_URL}/auth/github/me`, headerConfig());
		return response.data
	} catch (error) {
		return rejectWithValue(error.response.data || 'An error occurred');
	}
})

export const getUser = createAsyncThunk('/authentication/get-user', async (_,{rejectWithValue}) => {
	try {
		const response = await axios.get(`${BASE_URL}/auth/get-user`,headerConfig());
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