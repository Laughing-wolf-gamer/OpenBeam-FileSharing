import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios"
import { BASE_URL, headerConfig } from "../../config";

const initialState = {
	isLoading:true,
	error: null,
	message: null,
	files:null,
	pagination:null,
}

const authSlice = createSlice({
	name: 'files',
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
		builder.addCase(fetchAllFilesByQuery.pending, (state, action) => {
			state.isLoading = true;
			state.isAuthenticated = false;
			state.error = null;
		})
		.addCase(fetchAllFilesByQuery.rejected, (state, action) => {
			console.log("Error Occurred: ",action.payload);
			state.error = action.payload?.message;
			state.isLoading = false;
		})
		.addCase(fetchAllFilesByQuery.fulfilled, (state,action) => {
			state.isLoading = false;
			state.error = null;
			state.message = action.payload?.message;
			state.files = action.payload?.files
			state.pagination = action.payload?.pagination;
		})
	},
});

export const fetchAllFilesByQuery = createAsyncThunk(
	'/files/admin/all', // Action type
	async ({page = 1,limit = 5,keyWord}, { rejectWithValue }) => {
		try {
			const response = await axios.get(`${BASE_URL}/admin/files/fetch-all?page=${page}&limit=${limit}&keyWord=${keyWord}`,headerConfig());
			return response.data; // On success, return the response data (user details, token, etc.)
		} catch (error) {
			// If an error occurs, reject the action with error response data
			return rejectWithValue(error.response ? error.response.data : 'An error occurred');
		}
	}
);



export const {clearError,clearMessage,logOutUser} = authSlice.actions
export default authSlice.reducer