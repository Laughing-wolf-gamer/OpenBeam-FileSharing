import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios"
import { BASE_URL, headerConfig } from "../../config";

const initialState = {
	isLoading:true,
	Setting:null,
	error: null,
	message: null
}

const settingSlice = createSlice({
	name: 'settings',
	initialState,
	reducers: {
		clearError: (state, action) => {
			state.error = null;
		},
		clearMessage: (state, action) => {
			state.message = null;
		},
	},
	extraReducers: (builder) => {
		builder.addCase(fetchFullSettings.pending, (state, action) => {
			state.isLoading = true;
			state.error = null;
		})
		.addCase(fetchFullSettings.rejected, (state, action) => {
			state.error = action.payload?.message;
			state.isLoading = false;
		})
		.addCase(fetchFullSettings.fulfilled, (state,action) => {
			state.isLoading = false;
			state.error = null;
			state.message = null;
			state.Setting = action.payload?.settings
		})
		.addCase(subscribeToNewsLetter.pending, (state, action) => {
			state.isLoading = true;
			state.error = null;
		})
		.addCase(subscribeToNewsLetter.rejected, (state, action) => {
			state.error = action.payload?.message;
			state.isLoading = false;
		})
		.addCase(subscribeToNewsLetter.fulfilled, (state, action) => {
			state.message = action.payload?.message;
		})
	},
});


export const fetchFullSettings = createAsyncThunk(
	'/setting/full', // Action type
	async (_, { rejectWithValue }) => {
		try {
			const response = await axios.get(`${BASE_URL}/settings`,headerConfig());
			return response.data; // On success, return the response data (user details, token, etc.)
		} catch (error) {
			// If an error occurs, reject the action with error response data
			return rejectWithValue(error.response ? error.response.data : 'An error occurred');
		}
	}
);


export const subscribeToNewsLetter = createAsyncThunk(
	'/setting/newsletter', // Action type
	async (email, { rejectWithValue }) => {
		try {
			const response = await axios.post(`${BASE_URL}/settings/subscribe-newsletter`, { email }, headerConfig());
			return response.data; // On success, return the response data
		} catch (error) {
			// If an error occurs, reject the action with error response data
			return rejectWithValue(error.response ? error.response.data : 'An error occurred');
		}
	}
);

export const {clearError,clearMessage} = settingSlice.actions
export default settingSlice.reducer