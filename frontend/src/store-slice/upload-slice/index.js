import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios"
import { BASE_URL, headerConfig } from "../../config";


const initialState = {
	isLoading:false,
	files:[],
	RecentUploads:[],
}

const uploadsSlice = createSlice({
	name: 'uploads',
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
		builder.addCase(fetchAllUploads.pending, (state, action) => {
			state.isLoading = true;
		})
		.addCase(fetchAllUploads.rejected, (state, action) => {
			console.log("Error Occurred: ",action.payload);
			state.error = action.payload?.message;
			state.isLoading = false;
		})
		.addCase(fetchAllUploads.fulfilled, (state,action) => {
			state.isLoading = false;
			state.error = null;
			state.message = action.payload?.message;
			state.files = action.payload.files
		}).addCase(fetchRecentUploads.pending, (state, action) => {
			state.isLoading = true;
		}).addCase(fetchRecentUploads.rejected, (state, action) => {
			console.log("Error Occurred: ",action.payload);
			state.error = action.payload?.message;
			state.isLoading = false;
		}).addCase(fetchRecentUploads.fulfilled, (state,action) => {
			state.isLoading = false;
			state.error = null;
			state.message = action.payload?.message;
			state.RecentUploads = action.payload.files
		})
	},
});

export const fetchAllUploads = createAsyncThunk(
	'/uploads/get-uploads', // Action type
	async (_, { rejectWithValue }) => {
		try {
			const response = await axios.get(`${BASE_URL}/upload/get-uploads-user`, headerConfig());
			return response.data; // On success, return the response data (user details, token, etc.)
		} catch (error) {
			// If an error occurs, reject the action with error response data
			return rejectWithValue(error.response ? error.response.data : 'An error occurred');
		}
	}
);
export const fetchRecentUploads = createAsyncThunk(
	'/uploads/get-recent', // Action type
	async (_, { rejectWithValue }) => {
		try {
			const response = await axios.get(`${BASE_URL}/upload/get-recent-uploads`, headerConfig());
			return response.data; // On success, return the response data (user details, token, etc.)
		} catch (error) {
			// If an error occurs, reject the action with error response data
			return rejectWithValue(error.response ? error.response.data : 'An error occurred');
		}
	}
);

export const deleteUploads = createAsyncThunk(
	'/uploads/delete', // Action type
	async (id, { rejectWithValue }) => {
		try {
			const response = await axios.delete(`${BASE_URL}/upload/delete/${id}`, headerConfig());
			return response.data; // On success, return the response data (user details, token, etc.)
		} catch (error) {
			// If an error occurs, reject the action with error response data
			return rejectWithValue(error.response ? error.response.data : 'An error occurred');
		}
	}
)


export const{clearError,clearMessage,logOutUser} = uploadsSlice.actions
export default uploadsSlice.reducer