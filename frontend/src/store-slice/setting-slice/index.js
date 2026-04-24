import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axiosInstance from "../../utils/axiosInstance";

const initialState = {
	isLoading: false,
	isSubscribing: false,
	hasLoaded: false,
	Setting: null,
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
		builder
		.addCase(fetchFullSettings.pending, (state) => {
			state.isLoading = true;
			state.error = null;
		})

		.addCase(fetchFullSettings.fulfilled, (state, action) => {
			state.isLoading = false;
			state.hasLoaded = true;
			state.error = null;
			state.message = null;
			state.Setting = action.payload?.settings;
		})

		.addCase(fetchFullSettings.rejected, (state, action) => {
			state.isLoading = false;
			state.hasLoaded = false;
			state.error = action.payload?.message;
		})
		.addCase(subscribeToNewsLetter.pending, (state) => {
			state.isSubscribing = true;
			state.error = null;
		})

		.addCase(subscribeToNewsLetter.fulfilled, (state, action) => {
			state.isSubscribing = false;
			state.message = action.payload?.message;
		})

		.addCase(subscribeToNewsLetter.rejected, (state, action) => {
			state.isSubscribing = false;
			state.error = action.payload?.message;
		})
	},
});


export const fetchFullSettings = createAsyncThunk(
	'/setting/full', // Action type
	async (_, { rejectWithValue }) => {
		try {
			const response = await axiosInstance.get(`/settings`);
			return response.data;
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
			const response = await axiosInstance.post(`/settings/subscribe-newsletter`, { email });
			return response.data; // On success, return the response data
		} catch (error) {
			// If an error occurs, reject the action with error response data
			return rejectWithValue(error.response ? error.response.data : 'An error occurred');
		}
	}
);

export const {clearError,clearMessage} = settingSlice.actions
export default settingSlice.reducer