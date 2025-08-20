import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios"
import { BASE_URL, headerConfig } from "../../config";
import logger from "../../utils/logger.utils";


const initialState = {
	isLoading:true,
	files:[],
	Pagination:null,
	RecentUploads:[],
	folderTree:[],
	selectedFolderTree:null,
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
        },
		clearSelectedFolder:(state,action)=>{
			state.selectedFolderTree = null;
		}
	},
	extraReducers: (builder) => {
		builder.addCase(fetchAllUploads.pending, (state, action) => {
			state.isLoading = true;
		})
		.addCase(fetchAllUploads.rejected, (state, action) => {
			state.error = action.payload?.message;
			state.isLoading = false;
		})
		.addCase(fetchAllUploads.fulfilled, (state,action) => {
			state.isLoading = false;
			state.error = null;
			state.message = action.payload?.message;
			state.Pagination = action.payload?.pagination;
			state.files = action.payload?.files
		}).addCase(fetchRecentUploads.pending, (state, action) => {
			state.isLoading = true;
		}).addCase(fetchRecentUploads.rejected, (state, action) => {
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
			state.error = action.payload?.message;
			state.isLoading = false;
            state.downloadingFile = null;
		}).addCase(tryDownloadFile.fulfilled, (state,action) => {
			state.isLoading = false;
			state.error = null;
			state.message = action.payload?.message;
			state.downloadingFile = action.payload;
		}).addCase(fetchShareFile.pending,(state,action) => {
			state.isLoading = true;
		}).addCase(fetchShareFile.rejected, (state, action) => {
            state.shareFile = null;
			state.isLoading = false;
			state.error = action.payload?.message;
		}).addCase(fetchShareFile.fulfilled, (state,action) => {
			state.shareFile = action.payload

			state.message = action.payload?.message;
			state.isLoading = false;
			state.error = null;
		})
		.addCase(fetchAllFolders.pending, (state, action) => {
			state.isLoading = true;
		})
		.addCase(fetchAllFolders.rejected, (state, action) => {
			state.error = action.payload?.message;
			state.isLoading = false;
		})
		.addCase(fetchAllFolders.fulfilled, (state,action) => {
			state.isLoading = false;
			state.error = null;
			state.message = action.payload?.message;
			state.folderTree = action.payload?.folders
		})
		.addCase(fetchFolderById.pending, (state, action) => {
			state.isLoading = true;
			state.error = null;
			state.message = null;
		})
		.addCase(fetchFolderById.rejected, (state, action) => {
			state.error = action.payload?.message;
			state.isLoading = false;
		})
		.addCase(fetchFolderById.fulfilled, (state,action) => {
			state.isLoading = false;
			state.error = null;
			state.message = action.payload?.message;
			state.selectedFolderTree = action.payload?.metaData
		})
		.addCase(updateLifecycle.pending, (state) => {
			state.isLoading = true;
		})
		.addCase(updateLifecycle.rejected, (state, action) => {
			state.isLoading = false;
			state.error = action.payload?.message || 'Failed to update lifecycle';
		})
		.addCase(updateLifecycle.fulfilled, (state, action) => {
			state.isLoading = false;
			state.error = null;
			if(action.payload?.deleted){
				// If file got deleted remove from local state views
				if(state.shareFile && state.shareFile.fileId === action.meta.arg.id){
					state.shareFile = null;
				}
				state.message = 'File deleted due to lifecycle change';
			} else if(action.payload?.file){
				if(state.shareFile && state.shareFile.fileId === action.payload.file.fileId){
					state.shareFile = action.payload.file;
				}
				state.message = 'Lifecycle updated';
			}
		})
		.addCase(setShareFile.rejected, (state, action) => {
			state.isLoading = false;
			state.error = action.payload?.message || 'Failed to set share file';
		})
		.addCase(setShareFile.fulfilled, (state, action) => {
			state.isLoading = false;
			state.error = null;
			state.shareFile = action.payload.file;
		})
	},
});

export const fetchAllUploads = createAsyncThunk(
	'/uploads/get-uploads', // Action type
	async ({page=1,limit=10}, { rejectWithValue }) => {
		try {
			let url = window.location.href
			let link = url.includes('?') ? `?${url.split("?")[1]}&page=${page}&limit=${limit}` : `?&page=${page}&limit=${limit}`
			logger.log('Fetching all uploads:', link);
			const response = await axios.get(`${BASE_URL}/upload/get-uploads-user${link}`, headerConfig());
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
export const deleteBulk = createAsyncThunk(
	'/uploads/delete-bulk', // Action type
	async (ids, { rejectWithValue }) => {
		try {
			const response = await axios.delete(`${BASE_URL}/upload/delete-bulk`, {
				data: { ids },
				...headerConfig()
			});
			return response.data; // On success, return the response data (user details, token, etc.)
		} catch (error) {
			// If an error occurs, reject the action with error response data
			return rejectWithValue(error.response ? error.response.data : 'An error occurred');
		}
	}
);

export const tryDownloadFile = createAsyncThunk(
	'/uploads/download', // Action type
	async (id, { rejectWithValue }) => {
		try {
			const response = await axios.get(`${BASE_URL}/upload/download-data/${id}`, headerConfig());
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
	'/uploads/share-increment', // Action type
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

export const fetchAllFolders = createAsyncThunk(
	'/uploads/folders/all', // Action type
	async({page = 1,limit = 5}, { rejectWithValue }) => {
		try {
			let url = window.location.href
			let link = url.includes('?') ? `?${url.split("?")[1]}&page=${page}&limit=${limit}` : `?&page=${page}&limit=${limit}`
			const response = await axios.get(`${BASE_URL}/upload/folders/all-folders${link}`, headerConfig());
			return response.data; // On success, return the response data (user details, token, etc.)
		} catch (error) {
			// If an error occurs, reject the action with error response data
			return rejectWithValue(error.response ? error.response.data : 'An error occurred');
		}
	}	
)


export const fetchFolderById = createAsyncThunk(
	'/uploads/folder', // Action type
	async (id, { rejectWithValue }) => {
		try {
			const response = await axios.get(`${BASE_URL}/upload/folders/folder/${id}`, headerConfig());
			return response.data; // On success, return the response data (user details, token, etc.)
		} catch (error) {
			// If an error occurs, reject the action with error response data
			return rejectWithValue(error.response ? error.response.data : 'An error occurred');
		}
	}	
)

export const updateLifecycle = createAsyncThunk(
	'/uploads/lifecycle/update',
	async ({ id, data }, { rejectWithValue }) => {
		try {
			const response = await axios.patch(`${BASE_URL}/upload/lifecycle/${id}`, data, headerConfig());
			return response.data;
		} catch (error){
			return rejectWithValue(error.response ? error.response.data : 'An error occurred');
		}
	}
)



export const{clearError,clearMessage,clearDownloadingFile,clearSelectedFolder} = uploadsSlice.actions
export default uploadsSlice.reducer