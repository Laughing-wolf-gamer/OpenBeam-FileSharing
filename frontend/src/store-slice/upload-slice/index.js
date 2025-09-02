import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axiosInstance from "../../utils/axiosInstance";
import { BASE_URL, getOrCreateVisitorId } from "../../config";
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

const setPending = (state)=>{
	state.isLoading = true;
	state.error = null;
	state.message = null;
}
const setRejected = (state, action) => {
	state.isLoading = false;
	state.error = action.payload?.message;
	if(state.shareFile){
		state.shareFile = null;
	}
	state.message = null;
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
		},
		removeFileById:(state,action)=>{
			const fileId = action.payload;
			state.files = state.files.filter(file => file.fileId !== fileId);
			state.RecentUploads = state.RecentUploads.filter(file => file.fileId !== fileId);
		}
	},
	extraReducers: (builder) => {
		builder.addCase(fetchAllUploads.pending, setPending)
		.addCase(fetchAllUploads.rejected, setRejected)
		.addCase(fetchAllUploads.fulfilled, (state,action) => {
			state.isLoading = false;
			state.error = null;
			state.message = action.payload?.message;
			state.Pagination = action.payload?.pagination;
			state.files = action.payload?.files
		}).addCase(fetchRecentUploads.pending, setPending)
		.addCase(fetchRecentUploads.rejected, setRejected)
		.addCase(fetchRecentUploads.fulfilled, (state,action) => {
			state.isLoading = false;
			state.error = null;
			state.message = action.payload?.message;
			state.RecentUploads = action.payload.files
		})
		.addCase(fetchRecentUploadsByUniqueId.pending, setPending)
		.addCase(fetchRecentUploadsByUniqueId.rejected, setRejected)
		.addCase(fetchRecentUploadsByUniqueId.fulfilled, (state,action) => {
			state.isLoading = false;
			state.error = null;
			state.message = action.payload?.message;
			state.RecentUploads = action.payload.files
		})
		.addCase(tryDownloadFile.pending, setPending)
		.addCase(tryDownloadFile.rejected, setRejected)
		.addCase(tryDownloadFile.fulfilled, (state,action) => {
			state.isLoading = false;
			state.error = null;
			state.message = action.payload?.message;
			state.downloadingFile = action.payload;
		}).addCase(fetchShareFile.pending, setPending)
		.addCase(fetchShareFile.rejected, setRejected)
		.addCase(fetchShareFile.fulfilled, (state,action) => {
			state.shareFile = action.payload

			state.message = action.payload?.message;
			state.isLoading = false;
			state.error = null;
		})
		.addCase(fetchAllFolders.pending, setPending)
		.addCase(fetchAllFolders.rejected, setRejected)
		.addCase(fetchAllFolders.fulfilled, (state,action) => {
			state.isLoading = false;
			state.error = null;
			state.folderTree = action.payload?.folders
		})
		.addCase(fetchRecentFoldersByUniqueId.pending,setPending)
		.addCase(fetchRecentFoldersByUniqueId.rejected,setRejected)
		.addCase(fetchRecentFoldersByUniqueId.fulfilled, (state,action) => {
			state.isLoading = false;
			state.error = null;
			state.folderTree = action.payload?.folders;
		})

		.addCase(fetchFolderById.pending, setPending)
		.addCase(fetchFolderById.rejected, setRejected)
		.addCase(fetchFolderById.fulfilled, (state,action) => {
			state.isLoading = false;
			state.error = null;
			state.message = action.payload?.message;
			state.selectedFolderTree = action.payload?.metaData;
		})
		.addCase(fetchFolderByIdForUniqueId.pending,setPending)
		.addCase(fetchFolderByIdForUniqueId.rejected,setRejected)
		.addCase(fetchFolderByIdForUniqueId.fulfilled, (state,action) => {
			state.isLoading = false;
			state.error = null;
			state.message = action.payload?.message;
			state.selectedFolderTree = action.payload?.metaData
		})
		.addCase(updateLifecycle.pending, setPending)
		.addCase(updateLifecycle.rejected, setRejected)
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
		.addCase(setShareFile.pending, setPending)
		.addCase(setShareFile.rejected, setRejected)
		.addCase(setShareFile.fulfilled, (state, action) => {
			state.isLoading = false;
			state.error = null;
			state.shareFile = action.payload.file;
		})

		.addCase(removeFoldersBulk.pending, setPending)
		.addCase(removeFoldersBulk.rejected, setRejected)
		.addCase(removeFoldersBulk.fulfilled, (state, action) => {
			state.isLoading = false;
			state.error = null;
			state.message = action.payload?.message;
			action.payload?.folderIds.forEach(folderId => {
				state.folderTree = state.folderTree.filter(f => f.folderId !== folderId);
			});
		})
		.addCase(removeFolderBulkUniqueId.pending, setPending)
		.addCase(removeFolderBulkUniqueId.rejected, setRejected)
		.addCase(removeFolderBulkUniqueId.fulfilled, (state, action) => {
			state.isLoading = false;
			state.error = null;
			state.message = action.payload?.message;
			action.payload?.folderIds.forEach(folderId => {
				state.folderTree = state.folderTree.filter(f => f.folderId !== folderId);
			});
		})


		.addCase(removeFolder.pending, setPending)
		.addCase(removeFolder.rejected, setRejected)
		.addCase(removeFolder.fulfilled, (state, action) => {
			state.isLoading = false;
			state.error = null;
			state.message = action.payload?.message;
			state.folderTree = state.folderTree.filter(f=> f.folderId !== action.payload?.folderId);
		})
		.addCase(removeFolderUniqueId.pending, setPending)
		.addCase(removeFolderUniqueId.rejected, setRejected)
		.addCase(removeFolderUniqueId.fulfilled, (state, action) => {
			state.isLoading = false;
			state.error = null;
			state.message = action.payload?.message;
			state.folderTree = state.folderTree.filter(f => f.folderId !== action.payload?.folderId);
		})
		.addCase(deleteBulk.pending, setPending)
		.addCase(deleteBulk.rejected, setRejected)
		.addCase(deleteBulk.fulfilled, (state, action) => {
			state.isLoading = false;
			state.error = null;
			state.message = action.payload?.message;
			action.payload?.ids.forEach(fileId => {
				state.RecentUploads = state.RecentUploads?.filter(f => f.fileId !== fileId);
			})
			action.payload?.ids.forEach(fileId => {
				state.uploadedFiles = state.uploadedFiles?.filter(f => f.fileId !== fileId);
			})
		})
		.addCase(deleteUploadUniqueBulk.pending,setPending)
		.addCase(deleteUploadUniqueBulk.rejected,setRejected)
		.addCase(deleteUploadUniqueBulk.fulfilled, (state, action) => {
			state.isLoading = false;
			state.error = null;
			state.message = action.payload?.message;
			action.payload?.ids.forEach(fileId => {
				state.RecentUploads = state.RecentUploads?.filter(f => f.fileId !== fileId);
			})
			action.payload?.ids.forEach(fileId => {
				state.uploadedFiles = state.uploadedFiles?.filter(f => f.fileId !== fileId);
			})
		})

		.addCase(deleteUploads.pending, setPending)
		.addCase(deleteUploads.rejected, setRejected)
		.addCase(deleteUploads.fulfilled, (state, action) => {
			state.isLoading = false;
			state.error = null;
			state.message = action.payload?.message;
			state.RecentUploads = state.RecentUploads?.filter(f => f.fileId !== action.payload?.fileId);
			state.uploadedFiles = state.uploadedFiles?.filter(f => f.fileId !== action.payload?.fileId);
		})
		.addCase(deleteUploadUnique.pending,setPending)
		.addCase(deleteUploadUnique.rejected,setRejected)
		.addCase(deleteUploadUnique.fulfilled, (state, action) => {
			state.isLoading = false;
			state.error = null;
			state.message = action.payload?.message;
			state.RecentUploads = state.RecentUploads?.filter(f => f.fileId !== action.payload?.fileId);
			state.uploadedFiles = state.uploadedFiles?.filter(f => f.fileId !== action.payload?.fileId);
		})
		.addCase(mergeFileToZip.pending, setPending)
		.addCase(mergeFileToZip.rejected, setRejected)
		.addCase(mergeFileToZip.fulfilled, (state, action) => {
			state.isLoading = false;
			state.error = null;
			state.message = action.payload?.message;
		})
	},
});

export const mergeFileToZip = createAsyncThunk('/uploads/merge-zip', async (zipData, { rejectWithValue }) => {
	try {
		const response = await axiosInstance.post(`${BASE_URL}/upload/merge-zip`, zipData);
		return response.data;
	} catch (error) {
		const errMsg = error.response?.data?.message || error.message || 'An error occurred';
		return rejectWithValue({ message: errMsg });
	}
});

export const fetchAllUploads = createAsyncThunk(
	'/uploads/get-uploads', // Action type
	async ({page=1,limit=10}, { rejectWithValue }) => {
		try {
			let url = window.location.href
			let link = url.includes('?') ? `?${url.split("?")[1]}&page=${page}&limit=${limit}` : `?&page=${page}&limit=${limit}`
			const response = await axiosInstance.get(`${BASE_URL}/upload/get-uploads-user${link}`);
			return response.data;
		} catch (error) {
			const errMsg = error.response?.data?.message || error.message || 'An error occurred';
			return rejectWithValue({ message: errMsg });
		}
	}
);


export const fetchRecentUploads = createAsyncThunk(
	'/uploads/get-recent', // Action type
	async (_, { rejectWithValue }) => {
		try {
			const response = await axiosInstance.get(`${BASE_URL}/upload/get-recent-uploads`);
			return response.data;
		} catch (error) {
			const errMsg = error.response?.data?.message || error.message || 'An error occurred';
			return rejectWithValue({ message: errMsg });
		}
	}
);
export const fetchRecentUploadsByUniqueId = createAsyncThunk(
	'/uploads/get-recent-uploads-unique-id', // Action type
	async (_, { rejectWithValue }) => {
		try {
			const response = await axiosInstance.get(`${BASE_URL}/upload/get-uploads-unique-id?uniqueId=${getOrCreateVisitorId()}`);
			return response.data;
		} catch (error) {
			const errMsg = error.response?.data?.message || error.message || 'An error occurred';
			return rejectWithValue({ message: errMsg });
		}
	}
);

export const deleteUploads = createAsyncThunk(
	'/uploads/delete', // Action type
	async (id, { rejectWithValue }) => {
		try {
			const response = await axiosInstance.delete(`${BASE_URL}/upload/delete/${id}`);
			return response.data;
		} catch (error) {
			const errMsg = error.response?.data?.message || error.message || 'An error occurred';
			logger.error("Error deleting upload:", { id, error: errMsg });
			return rejectWithValue({ message: errMsg });
		}
	}
)
export const deleteUploadUnique = createAsyncThunk(
	'/uploads/delete-unique', // Action type
	async (id, { rejectWithValue }) => {
		try {
			const response = await axiosInstance.delete(`${BASE_URL}/upload/delete-unique/${id}?uniqueId=${getOrCreateVisitorId()}`);
			return response.data;
		} catch (error) {
			const errMsg = error.response?.data?.message || error.message || 'An error occurred';
			return rejectWithValue({ message: errMsg });
		}
	}
)
export const deleteUploadUniqueBulk = createAsyncThunk(
	'/uploads/delete-unique-bulk', // Action type
	async (ids, { rejectWithValue }) => {
		try {
			const response = await axiosInstance.delete(`${BASE_URL}/upload/delete-unique-bulk`, {
				data: { ids, uniqueId: getOrCreateVisitorId() },
			});
			return response.data;
		} catch (error) {
			const errMsg = error.response?.data?.message || error.message || 'An error occurred';
			return rejectWithValue({ message: errMsg });
		}
	}
)

export const deleteBulk = createAsyncThunk(
	'/uploads/delete-bulk', // Action type
	async (ids, { rejectWithValue }) => {
		try {
			const response = await axiosInstance.delete(`${BASE_URL}/upload/delete-bulk`, {
				data: { ids },
			});
			return response.data;
		} catch (error) {
			const errMsg = error.response?.data?.message || error.message || 'An error occurred';
			return rejectWithValue({ message: errMsg });
		}
	}
);

export const tryDownloadFile = createAsyncThunk(
	'/uploads/download', // Action type
	async (id, { rejectWithValue }) => {
		try {
			const response = await axiosInstance.get(`${BASE_URL}/downloads/download-data/${id}`);
			return response.data;
		} catch (error) {
			const errMsg = error.response?.data?.message || error.message || 'An error occurred';
			return rejectWithValue({ message: errMsg });
		}
	}
)

export const tryDecryptFile = createAsyncThunk(
	'/uploads/decrypt', // Action type
	async ({id,password}, { rejectWithValue }) => {
		try {
			const response = await axiosInstance.get(`${BASE_URL}/upload/decrypt/${id}?password=${password}`);
			return response.data;
		} catch (error) {
			const errMsg = error.response?.data?.message || error.message || 'An error occurred';
			return rejectWithValue({ message: errMsg });
		}
	}
)

export const fetchShareFile = createAsyncThunk(
	'/uploads/share', // Action type
	async (id, { rejectWithValue }) => {
		try {
			const response = await axiosInstance.get(`${BASE_URL}/upload/share-data/${id}`);
			return response.data;
		} catch (error) {
			const errMsg = error.response?.data?.message || error.message || 'An error occurred';
			return rejectWithValue({ message: errMsg });
		}
	}
)

export const setShareFile = createAsyncThunk(
	'/uploads/share-increment', // Action type
	async ({id,userId}, { rejectWithValue }) => {
		try {
			const response = await axiosInstance.put(`${BASE_URL}/upload/share-file/${id}`,{userId});
			return response.data;
		} catch (error) {
			const errMsg = error.response?.data?.message || error.message || 'An error occurred';
			return rejectWithValue({ message: errMsg });
		}
	}
)

export const fetchAllFolders = createAsyncThunk(
	'/uploads/folders/all', // Action type
	async({page = 1,limit = 5}, { rejectWithValue }) => {
		try {
			let url = window.location.href
			let link = url.includes('?') ? `?${url.split("?")[1]}&page=${page}&limit=${limit}` : `?&page=${page}&limit=${limit}`
			const response = await axiosInstance.get(`${BASE_URL}/upload/folders/all-folders${link}`);
			return response.data;
		} catch (error) {
			const errMsg = error.response?.data?.message || error.message || 'An error occurred';
			return rejectWithValue({ message: errMsg });
		}
	}
)

export const fetchRecentFoldersByUniqueId = createAsyncThunk(
	'/uploads/folders/recent-by-unique-id', // Action type
	async (_, { rejectWithValue }) => {
		try {
			const response = await axiosInstance.get(`${BASE_URL}/upload/folders/get-folders-unique-id?uniqueId=${getOrCreateVisitorId()}`);
			return response.data;
		} catch (error) {
			const errMsg = error.response?.data?.message || error.message || 'An error occurred';
			return rejectWithValue({ message: errMsg });
		}
	}
);

export const fetchFolderById = createAsyncThunk(
	'/uploads/folder', // Action type
	async (id, { rejectWithValue }) => {
		try {
			const response = await axiosInstance.get(`${BASE_URL}/downloads/folders/folder/${id}`);
			return response.data;
		} catch (error) {
			const errMsg = error.response?.data?.message || error.message || 'An error occurred';
			return rejectWithValue({ message: errMsg });
		}
	}
)
export const fetchFolderByIdForUniqueId = createAsyncThunk(
	'/uploads/folder/unique', // Action type
	async (folderId, { rejectWithValue }) => {
		try {
			const response = await axiosInstance.get(`${BASE_URL}/downloads/folders/get-by-uniqueqId/${folderId}?uniqueId=${getOrCreateVisitorId()}`);
			return response.data;
		} catch (error) {
			const errMsg = error.response?.data?.message || error.message || 'An error occurred';
			return rejectWithValue({ message: errMsg });
		}
	}
)

export const removeFoldersBulk = createAsyncThunk(
	'/uploads/folders/remove-bulk',
	async (folderIds, { rejectWithValue }) => {
		try {
			const response = await axiosInstance.delete(`${BASE_URL}/upload/folders/delete-bulk`, {
				data: { folderIds },
			});
			return response.data;
		} catch (error) {
			const errMsg = error.response?.data?.message || error.message || 'An error occurred';
			return rejectWithValue({ message: errMsg });
		}
	}
);
export const removeFolderBulkUniqueId = createAsyncThunk(
	'/uploads/folder/remove-unique-bulk',
	async (folderIds, { rejectWithValue }) => {
		try {
			const response = await axiosInstance.delete(`${BASE_URL}/upload/folders/delete-bulk-unique?uniqueId=${getOrCreateVisitorId()}`, {
				data: { folderIds },
			});
			return response.data;
		} catch (error) {
			const errMsg = error.response?.data?.message || error.message || 'An error occurred';
			return rejectWithValue({ message: errMsg });
		}
	}
)
export const removeFolder = createAsyncThunk(
	'/uploads/folder/remove',
	async (id, { rejectWithValue }) => {
		try {
			const response = await axiosInstance.delete(`${BASE_URL}/upload/folders/delete/${id}`);
			return response.data;
		} catch (error) {
			const errMsg = error.response?.data?.message || error.message || 'An error occurred';
			return rejectWithValue({ message: errMsg });
		}
	}
)
export const removeFolderUniqueId = createAsyncThunk(
	'/uploads/folder/remove-unique',
	async (id, { rejectWithValue }) => {
		try {
			const response = await axiosInstance.delete(`${BASE_URL}/upload/folders/delete-unique/${id}?uniqueId=${getOrCreateVisitorId()}`);
			return response.data;
		} catch (error) {
			const errMsg = error.response?.data?.message || error.message || 'An error occurred';
			return rejectWithValue({ message: errMsg });
		}
	}
)


export const updateLifecycle = createAsyncThunk(
	'/uploads/lifecycle/update',
	async ({ id, data }, { rejectWithValue }) => {
		try {
			const response = await axiosInstance.patch(`${BASE_URL}/upload/lifecycle/${id}`, data);
			return response.data;
		} catch (error){
			const errMsg = error.response?.data?.message || error.message || 'An error occurred';
			return rejectWithValue({ message: errMsg });
		}
	}
)



export const{clearError,clearMessage,clearDownloadingFile,clearSelectedFolder,removeFileById} = uploadsSlice.actions
export default uploadsSlice.reducer