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
		builder.addCase(updateStaticValues.pending, (state, action) => {
			state.isLoading = true;
			state.error = null;
		})
		.addCase(updateStaticValues.rejected, (state, action) => {
			console.log("Error Occurred: ",action.payload);
			state.error = action.payload?.message;
			state.isLoading = false;
		})
		.addCase(updateStaticValues.fulfilled, (state,action) => {
			state.isLoading = false;
			state.error = null;
			state.message = action.payload?.message;
			state.Setting = action.payload?.settings
		}).addCase(updateEmailTemplates.pending, (state, action) => {
			state.isLoading = true;
			state.error = null;
		})
		.addCase(updateEmailTemplates.rejected, (state, action) => {
			console.log("Error Occurred: ",action.payload);
			state.error = action.payload?.message;
			state.isLoading = false;
		})
		.addCase(updateEmailTemplates.fulfilled, (state,action) => {
			state.isLoading = false;
			state.error = null;
			state.message = action.payload?.message;
			state.Setting = action.payload?.settings
		}).addCase(fetchFullSettings.pending, (state, action) => {
			state.isLoading = true;
			state.error = null;
		})
		.addCase(fetchFullSettings.rejected, (state, action) => {
			console.log("Error Occurred: ",action.payload);
			state.error = action.payload?.message;
			state.isLoading = false;
		})
		.addCase(fetchFullSettings.fulfilled, (state,action) => {
			state.isLoading = false;
			state.error = null;
			state.message = action.payload?.message;
			state.Setting = action.payload?.settings
		})
	},
});

export const updateStaticValues = createAsyncThunk(
	'/setting/admin/static', // Action type
	async (data, { rejectWithValue }) => {
		try {
			const response = await axios.put(`${BASE_URL}/settings/update-static`, data,headerConfig());
			return response.data; // On success, return the response data (user details, token, etc.)
		} catch (error) {
			// If an error occurs, reject the action with error response data
			return rejectWithValue(error.response ? error.response.data : 'An error occurred');
		}
	}
);

export const updateEmailTemplates = createAsyncThunk(
	'/setting/admin/email', // Action type
	async (data, { rejectWithValue }) => {
		try {
			const response = await axios.put(`${BASE_URL}/settings/update-email`, data,headerConfig());
			return response.data; // On success, return the response data (user details, token, etc.)
		} catch (error) {
			// If an error occurs, reject the action with error response data
			return rejectWithValue(error.response ? error.response.data : 'An error occurred');
		}
	}
);

export const fetchFullSettings = createAsyncThunk(
	'/setting/admin/full', // Action type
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



export const {clearError,clearMessage} = settingSlice.actions
export default settingSlice.reducer