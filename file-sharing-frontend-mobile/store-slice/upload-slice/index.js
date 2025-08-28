import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios"
import { BASE_URL, headerConfig } from "../../config";


const initialState = {
	isLoading:false,
	files:[],
	RecentUploads:[],
	downloadingFile:null,
	shareFile:null,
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
        clearDownloadingFile: (state, action) => {
            state.downloadingFile = null;
        }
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
		}).addCase(tryDownloadFile.pending, (state, action) => {
			state.isLoading = true;
		}).addCase(tryDownloadFile.rejected, (state, action) => {
			console.log("Error Occurred: ",action.payload);
			state.error = action.payload?.message;
			state.isLoading = false;
		}).addCase(tryDownloadFile.fulfilled, (state,action) => {
			state.isLoading = false;
			state.error = null;
			state.message = action.payload?.message;
			console.log("Downloading File: ",action.payload);
			state.downloadingFile = action.payload;
		}).addCase(fetchShareFile.pending,(state,action) => {
			state.isLoading = true;
		}).addCase(fetchShareFile.rejected, (state, action) => {
			console.log("Error Occurred: ",action.payload);
			state.error = action.payload?.message;
			state.isLoading = false;
		}).addCase(fetchShareFile.fulfilled, (state,action) => {
			state.isLoading = false;
			state.error = null;
			state.message = action.payload?.message;
			state.shareFile = action.payload
		})
	},
});

export const fetchAllUploads = createAsyncThunk(
	'/uploads/get-uploads', // Action type
	async (_, { rejectWithValue }) => {
		try {
            const header = await headerConfig();
			const response = await axios.get(`${BASE_URL}/upload/get-uploads-user`, header);
			return response.data; // On success, return the response data (user details, token, etc.)
		} catch (error) {
			if (axios.isAxiosError(error)) {
                return rejectWithValue(error.response?.data || error.message);
            }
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
			if (axios.isAxiosError(error)) {
                return rejectWithValue(error.response?.data || error.message);
            }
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
			if (axios.isAxiosError(error)) {
                return rejectWithValue(error.response?.data || error.message);
            }
			return rejectWithValue(error.response ? error.response.data : 'An error occurred');
		}
	}
)


export const tryDownloadFile = createAsyncThunk(
	'/uploads/download', // Action type
	async (id, { rejectWithValue }) => {
		try {
            console.log("Attempting to download file: ",id);
			const response = await axios.get(`${BASE_URL}/downloads/download-data/${id}`, headerConfig());
			return response.data; // On success, return the response data (user details, token, etc.)
		} catch (error) {
			// If an error occurs, reject the action with error response data
			return rejectWithValue(error.response ? error.response.data : 'An error occurred');
		}
	}
)

export const tryDecryptFile = createAsyncThunk(
	'/uploads/decrypt', // Action type
	async ({id,password}, { rejectWithValue }) => {
		try {
			const response = await axios.get(`${BASE_URL}/upload/decrypt/${id}?password=${password}`, headerConfig());
			return response.data; // On success, return the response data (user details, token, etc.)
		} catch (error) {
			// If an error occurs, reject the action with error response data
			return rejectWithValue(error.response ? error.response.data : 'An error occurred');
		}
	}
)

export const fetchShareFile = createAsyncThunk(
	'/uploads/share', // Action type
	async (id, { rejectWithValue }) => {
		try {
			const response = await axios.get(`${BASE_URL}/upload/share-data/${id}`, headerConfig());
			return response.data; // On success, return the response data (user details, token, etc.)
		} catch (error) {
			// If an error occurs, reject the action with error response data
			return rejectWithValue(error.response ? error.response.data : 'An error occurred');
		}
	}
)

export const setShareFile = createAsyncThunk(
	'/uploads/share', // Action type
	async ({id,userId}, { rejectWithValue }) => {
		try {
			const response = await axios.put(`${BASE_URL}/upload/share-file/${id}`,{userId}, headerConfig());
			return response.data; // On success, return the response data (user details, token, etc.)
		} catch (error) {
			// If an error occurs, reject the action with error response data
			return rejectWithValue(error.response ? error.response.data : 'An error occurred');
		}
	}
)



export const{clearError,clearMessage,clearDownloadingFile} = uploadsSlice.actions
export default uploadsSlice.reducer