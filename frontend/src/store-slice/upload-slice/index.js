import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axiosInstance from "../../utils/axiosInstance";
import { BASE_URL, CHUNK_SIZE, getOrCreateVisitorId, MAX_RETRIES } from "../../config";
import logger from "../../utils/logger.utils";
import { isBrowser } from "../../utils/browser";

const isUploadsPending = (action) =>
    action.type.startsWith("/uploads/") && action.type.endsWith("/pending");
const isUploadsRejected = (action) =>
    action.type.startsWith("/uploads/") && action.type.endsWith("/rejected");
const isUploadsFulfilled = (action) =>
    action.type.startsWith("/uploads/") && action.type.endsWith("/fulfilled");

const toPercent = (value) => {
    const n = Number(value);
    if (!Number.isFinite(n)) return 0;
    return Math.max(0, Math.min(100, Math.round(n)));
};

export const mergeFileToZip = createAsyncThunk("/uploads/merge-zip", async (zipData, { rejectWithValue }) => {
    try {
        const response = await axiosInstance.post(`${BASE_URL}/upload/merge-zip`, zipData);
        return response.data;
    } catch (error) {
        const errMsg = error.response?.data?.message || error.message || "An error occurred";
        return rejectWithValue({ message: errMsg });
    }
});

export const mergeFileToZipUniqueId = createAsyncThunk("/uploads/merge-zip-unique", async (zipData, { rejectWithValue }) => {
    try {
        const response = await axiosInstance.post(
            `${BASE_URL}/upload/merge-zip-uniqueId?uniqueId=${getOrCreateVisitorId()}`,
            zipData
        );
        return response.data;
    } catch (error) {
        const errMsg = error.response?.data?.message || error.message || "An error occurred";
        return rejectWithValue({ message: errMsg });
    }
});

export const fetchAllUploads = createAsyncThunk("/uploads/get-uploads", async ({ page = 1, limit = 8, ...filters }, { rejectWithValue }) => {
    try {
        const params = new URLSearchParams({ ...filters, page, limit });
        const response = await axiosInstance.get(`${BASE_URL}/upload/get-uploads-user?${params.toString()}`);
        return response.data;
    } catch (error) {
        const errMsg = error.response?.data?.message || error.message || "An error occurred";
        return rejectWithValue({ message: errMsg });
    }
});

export const fetchOwnedUploadById = createAsyncThunk('/uploads/get-owned-file', async (id, { rejectWithValue }) => {
    try {
        if (!id) throw new Error('File ID is required');
        const response = await axiosInstance.get(`${BASE_URL}/upload/file/${id}`);
        return response.data;
    } catch (error) {
        const errMsg = error.response?.data?.message || error.message || 'An error occurred';
        return rejectWithValue({ message: errMsg });
    }
});

export const fetchRecentUploads = createAsyncThunk("/uploads/get-recent", async (_, { rejectWithValue }) => {
    try {
        const response = await axiosInstance.get(`${BASE_URL}/upload/get-recent-uploads`);
        return response.data;
    } catch (error) {
        const errMsg = error.response?.data?.message || error.message || "An error occurred";
        return rejectWithValue({ message: errMsg });
    }
});
export const fetchDropZoneFiles = createAsyncThunk("/uploads/get-dropzone-files", async (_, { rejectWithValue }) => {
	try {
		const response = await axiosInstance.get(`${BASE_URL}/upload/drop-zone-files`);
        return response.data;
    } catch (error) {
        const errMsg = error.response?.data?.message || error.message || "An error occurred";
        return rejectWithValue({ message: errMsg });
    }
});
export const fetchRecentUploadsByUniqueId = createAsyncThunk(
    "/uploads/get-recent-uploads-unique-id",
    async (_, { rejectWithValue }) => {
        try {
            const response = await axiosInstance.get(
                `${BASE_URL}/upload/get-uploads-unique-id?uniqueId=${getOrCreateVisitorId()}`
            );
            return response.data;
        } catch (error) {
            const errMsg = error.response?.data?.message || error.message || "An error occurred";
            return rejectWithValue({ message: errMsg });
        }
    }
);

export const deleteUploads = createAsyncThunk("/uploads/delete", async (id, { rejectWithValue }) => {
    try {
        const response = await axiosInstance.delete(`${BASE_URL}/upload/delete/${id}?uniqueId=${getOrCreateVisitorId()}`);
        return response.data;
    } catch (error) {
        const errMsg = error.response?.data?.message || error.message || "An error occurred";
        logger.error("Error deleting upload:", { id, error: errMsg });
        return rejectWithValue({ message: errMsg });
    }
});

export const deleteUploadUnique = createAsyncThunk("/uploads/delete-unique", async (id, { rejectWithValue }) => {
    try {
		if(!id) throw new Error("File ID is required for deletion");
        const response = await axiosInstance.delete(
            `${BASE_URL}/upload/delete-unique/${id}?uniqueId=${getOrCreateVisitorId()}`
        );
        return response.data;
    } catch (error) {
        const errMsg = error.response?.data?.message || error.message || "An error occurred";
        return rejectWithValue({ message: errMsg });
    }
});

export const deleteUploadUniqueBulk = createAsyncThunk("/uploads/delete-unique-bulk", async (ids, { rejectWithValue }) => {
    try {
		if(ids <= 0) throw new Error("No file IDs provided for deletion");
        const response = await axiosInstance.delete(`${BASE_URL}/upload/delete-unique-bulk?uniqueId=${getOrCreateVisitorId()}`, {
            data: { ids }
        });
        return response.data;
    } catch (error) {
        const errMsg = error.response?.data?.message || error.message || "An error occurred";
        return rejectWithValue({ message: errMsg });
    }
});

export const deleteBulk = createAsyncThunk("/uploads/delete-bulk", async (ids, { rejectWithValue }) => {
    try {
		if(ids <= 0) throw new Error("No file IDs provided for deletion");
        const response = await axiosInstance.delete(`${BASE_URL}/upload/delete-bulk`, {
            data: { ids }
        });
        return response.data;
    } catch (error) {
        const errMsg = error.response?.data?.message || error.message || "An error occurred";
        return rejectWithValue({ message: errMsg });
    }
});

export const updateDownloadingFileLocation = createAsyncThunk("/uploads/download-location", async ({id, location}, { rejectWithValue }) => {
    try {
		if(!id) throw new Error("File ID is required for download");
        const response = await axiosInstance.put(`${BASE_URL}/downloads/download/loc/${id}`, location);
        return response.data;
    } catch (error) {
        const errMsg = error.response?.data?.message || error.message || "An error occurred";
        return rejectWithValue({ message: errMsg });
    }
});
export const tryDownloadFile = createAsyncThunk("/uploads/download", async (id, { rejectWithValue }) => {
    try {
		if(!id) throw new Error("File ID is required for download");
        const response = await axiosInstance.get(`${BASE_URL}/downloads/download-data/${id}`);
        return response.data;
    } catch (error) {
        const errMsg = error.response?.data?.message || error.message || "An error occurred";
        return rejectWithValue({ message: errMsg });
    }
});

export const tryDecryptFile = createAsyncThunk("/uploads/decrypt", async ({ id, password }, { rejectWithValue }) => {
    try {
        const response = await axiosInstance.get(`${BASE_URL}/upload/decrypt/${id}?password=${password}`);
        return response.data;
    } catch (error) {
        const errMsg = error.response?.data?.message || error.message || "An error occurred";
        return rejectWithValue({ message: errMsg });
    }
});

export const fetchShareFile = createAsyncThunk("/uploads/share", async (id, { rejectWithValue }) => {
    try {
		if(!id) throw new Error("File ID is required to fetch share data");
        const response = await axiosInstance.get(`${BASE_URL}/upload/share-data/${id}`);
        return response.data;
    } catch (error) {
        const errMsg = error.response?.data?.message || error.message || "An error occurred";
        return rejectWithValue({ message: errMsg });
    }
});

export const setShareFile = createAsyncThunk("/uploads/share-increment", async ({ id, userId }, { rejectWithValue }) => {
    try {
		if(!id) throw new Error("File ID is required to fetch share data");
        const response = await axiosInstance.put(`${BASE_URL}/upload/share-file/${id}`, { userId });
        return response.data;
    } catch (error) {
        const errMsg = error.response?.data?.message || error.message || "An error occurred";
        return rejectWithValue({ message: errMsg });
    }
});

export const fetchAllFolders = createAsyncThunk(
    "/uploads/folders/all",
    async ({ page = 1, limit = 5 }, { rejectWithValue }) => {
        try {
            const url = isBrowser ? window.location.href : "";
            const link = url.includes("?") ? `?${url.split("?")[1]}&page=${page}&limit=${limit}` : `?&page=${page}&limit=${limit}`;
            const response = await axiosInstance.get(`${BASE_URL}/upload/folders/all-folders${link}`);
            return response.data;
        } catch (error) {
            const errMsg = error.response?.data?.message || error.message || "An error occurred";
            return rejectWithValue({ message: errMsg });
        }
    }
);

export const fetchRecentFoldersByUniqueId = createAsyncThunk(
    "/uploads/folders/recent-by-unique-id",
    async (_, { rejectWithValue }) => {
        try {
            const response = await axiosInstance.get(
                `${BASE_URL}/upload/folders/get-folders-unique-id?uniqueId=${getOrCreateVisitorId()}`
            );
            return response.data;
        } catch (error) {
            const errMsg = error.response?.data?.message || error.message || "An error occurred";
            return rejectWithValue({ message: "" });
        }
    }
);

export const fetchFolderById = createAsyncThunk("/uploads/folder", async (id, { rejectWithValue }) => {
    try {
        const response = await axiosInstance.get(`${BASE_URL}/upload/folders/folder/${id}`);
        return response.data;
    } catch (error) {
        const errMsg = error.response?.data?.message || error.message || "An error occurred";
        return rejectWithValue({ message: errMsg });
    }
});

/* export const fetchFolderByIdForUniqueId = createAsyncThunk(
    "/uploads/folder/unique",
    async (folderId, { rejectWithValue }) => {
        try {
            const response = await axiosInstance.get(
                `${BASE_URL}/downloads/folders/get-by-uniqueqId/${folderId}?uniqueId=${getOrCreateVisitorId()}`
            );
            return response.data;
        } catch (error) {
            const errMsg = error.response?.data?.message || error.message || "An error occurred";
            return rejectWithValue({ message: errMsg });
        }
    }
); */

export const removeFolder = createAsyncThunk("/uploads/folder/remove", async (id, { rejectWithValue }) => {
    try {
        const response = await axiosInstance.delete(`${BASE_URL}/upload/folders/delete/${id}`);
        return response.data;
    } catch (error) {
        const errMsg = error.response?.data?.message || error.message || "An error occurred";
        return rejectWithValue({ message: errMsg });
    }
});

export const removeFolderUniqueId = createAsyncThunk("/uploads/folder/remove-unique", async (id, { rejectWithValue }) => {
    try {
        const response = await axiosInstance.delete(
            `${BASE_URL}/upload/folders/delete-unique/${id}?uniqueId=${getOrCreateVisitorId()}`
        );
        return response.data;
    } catch (error) {
        const errMsg = error.response?.data?.message || error.message || "An error occurred";
        return rejectWithValue({ message: errMsg });
    }
});

export const updateLifecycle = createAsyncThunk("/uploads/lifecycle/update", async ({ id, data }, { rejectWithValue }) => {
    try {
        const response = await axiosInstance.patch(`${BASE_URL}/upload/lifecycle/${id}`, data);
        return response.data;
    } catch (error) {
        const errMsg = error.response?.data?.message || error.message || "An error occurred";
        return rejectWithValue({ message: errMsg });
    }
});

export const replaceUploadedFile = createAsyncThunk("/uploads/replace-file", async ({ id, file }, { rejectWithValue, dispatch }) => {
    try {
        if (!id) throw new Error("File ID is required to replace file");
        if (!file) throw new Error("Replacement file is required");

        const replacementSessionId = `replace-${id}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
        const totalChunks = Math.ceil(file.size / CHUNK_SIZE);
        let uploadedBytes = 0;

        dispatch(setReplaceProgress({ fileId: id, progress: 0, status: 'uploading' }));

        for (let i = 0; i < totalChunks; i++) {
            const chunk = file.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
            const formData = new FormData();
            formData.append('chunk', chunk);

            let attempts = 0;
            while (attempts <= MAX_RETRIES) {
                try {
                    await axiosInstance.post(`${BASE_URL}/upload/replace-chunk`, formData, {
                        headers: {
                            'file-id': replacementSessionId,
                            'chunk-number': i,
                            'total-chunks': totalChunks,
                            'x-filename': file.name,
                            'x-chunk-size': chunk.size,
                        }
                    });
					uploadedBytes += chunk.size;
					const uploadProgress = file.size > 0 ? (uploadedBytes / file.size) * 95 : ((i + 1) / totalChunks) * 95;
					dispatch(setReplaceProgress({ fileId: id, progress: toPercent(uploadProgress), status: 'uploading' }));
                    break;
                } catch (error) {
                    attempts += 1;
                    if (attempts > MAX_RETRIES) throw error;
                    await new Promise((r) => setTimeout(r, attempts * 1000));
                }
            }
        }

		dispatch(setReplaceProgress({ fileId: id, progress: 98, status: 'merging' }));

        const response = await axiosInstance.post(`${BASE_URL}/upload/replace-merge`, {
            targetFileId: id,
            replaceSessionId: replacementSessionId,
            filename: file.name,
            size: file.size,
        });
		dispatch(setReplaceProgress({ fileId: id, progress: 100, status: 'done' }));
        return response.data;
    } catch (error) {
        if (id) {
			dispatch(clearReplaceProgress(id));
		}
        const errMsg = error.response?.data?.message || error.message || "An error occurred";
        return rejectWithValue({ message: errMsg });
    }
});

// Initial state
const initialState = {
    isLoading: true,
    error: null,
    message: null,

    files: [],
	dropZoneFiles:[],
    Pagination: null,
    RecentUploads: [],
    folderTree: [],
    selectedFolderTree: null,
    downloadingFile: null,
    shareFile: null,
    currentFileSettings: null,
    uploadedFiles: [],
	replaceProgressByFileId: {}
};

const uploadsSlice = createSlice({
    name: "uploads",
    initialState,
    reducers: {
        clearError: (state) => {
            state.error = null;
        },
        clearMessage: (state) => {
            state.message = null;
        },
        clearDownloadingFile: (state) => {
            state.downloadingFile = null;
        },
        clearSelectedFolder: (state) => {
            state.selectedFolderTree = null;
        },
        clearCurrentFileSettings: (state) => {
            state.currentFileSettings = null;
        },
		clearRecentUploads: (state) => {
			state.RecentUploads = [];
		},
        setReplaceProgress: (state, action) => {
            const fileId = action.payload?.fileId;
            if (!fileId) return;
            state.replaceProgressByFileId[fileId] = {
                progress: toPercent(action.payload?.progress),
                status: action.payload?.status || 'uploading',
            };
        },
        clearReplaceProgress: (state, action) => {
            const fileId = action.payload;
            if (!fileId) return;
            delete state.replaceProgressByFileId[fileId];
        },
        removeFileById: (state, action) => {
            const fileId = action.payload;
            state.files = state.files.filter((file) => file.fileId !== fileId);
            state.RecentUploads = state.RecentUploads.filter((file) => file.fileId !== fileId);
        }
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchRecentUploads.pending, (state, action) => {
                state.isLoading = true;
				state.RecentUploads = [];
            })
            .addCase(fetchRecentUploadsByUniqueId.pending, (state, action) => {
                state.isLoading = true;
            })
            .addCase(tryDownloadFile.pending, (state, _) => {
                state.downloadingFile = null;
            })
			.addCase(fetchAllFolders.pending, (state) => {
				state.isLoading = true;
                state.folderTree = [];
			})
			.addCase(fetchDropZoneFiles.pending, (state, action) => {
				state.isLoading = true;
			})
			.addCase(fetchRecentFoldersByUniqueId.pending, (state) => {
				state.isLoading = true;
				state.folderTree = [];
			})
            .addCase(fetchAllUploads.fulfilled, (state, action) => {
                state.Pagination = action.payload?.pagination;
                state.files = action.payload?.files;
            })
            .addCase(fetchOwnedUploadById.pending, (state) => {
                state.currentFileSettings = null;
            })
            .addCase(fetchOwnedUploadById.fulfilled, (state, action) => {
                state.currentFileSettings = action.payload?.file || null;
            })
            .addCase(fetchOwnedUploadById.rejected, (state) => {
                state.currentFileSettings = null;
            })
            .addCase(fetchRecentUploads.fulfilled, (state, action) => {
                state.RecentUploads = action.payload.files;
            })
			.addCase(fetchRecentUploads.rejected, (state, action) => {
				state.RecentUploads = [];
			})			
            .addCase(fetchRecentUploadsByUniqueId.fulfilled, (state, action) => {
                state.RecentUploads = action.payload.files;
				state.isLoading = false;
            })
            .addCase(fetchRecentUploadsByUniqueId.rejected, (state, action) => {
				state.isLoading = false;
            })
            .addCase(tryDownloadFile.fulfilled, (state, action) => {
				state.isLoading = false;
                state.downloadingFile = action.payload;
            })
			.addCase(tryDownloadFile.rejected, (state, action) => {
				state.downloadingFile = null;
				state.isLoading = false;
			})
			.addCase(fetchShareFile.pending, (state, action) => {
				state.isLoading = true;
				state.shareFile = null;
			})
            .addCase(fetchShareFile.fulfilled, (state, action) => {
				state.isLoading = false;
				logger.info("Fetched share file data:", action.payload);
                state.shareFile = action.payload?.file || null;
            })
			.addCase(fetchShareFile.rejected, (state, action) => {
				state.isLoading = false;
				state.shareFile = null;
				state.message = action.payload?.message || "Failed to fetch share file data";
			})
            .addCase(fetchAllFolders.fulfilled, (state, action) => {
                state.folderTree = action.payload?.folders;
				state.isLoading = false;
            })
			
            .addCase(fetchRecentFoldersByUniqueId.fulfilled, (state, action) => {
                state.folderTree = action.payload?.folders;
				state.isLoading = false;
            })
            .addCase(fetchFolderById.fulfilled, (state, action) => {
                state.selectedFolderTree = action.payload?.metaData;
            })
			.addCase(fetchFolderById.rejected, (state) => {
				state.selectedFolderTree = null;
			})
            .addCase(updateLifecycle.fulfilled, (state, action) => {
                if (action.payload?.deleted) {
                    if (state.shareFile && state.shareFile.fileId === action.meta.arg.id) {
                        state.shareFile = null;
                    }
                    if (state.currentFileSettings && state.currentFileSettings.fileId === action.meta.arg.id) {
                        state.currentFileSettings = null;
                    }
                    state.message = "File deleted due to lifecycle change";
                } else if (action.payload?.file) {
                    if (state.shareFile && state.shareFile.fileId === action.payload.file.fileId) {
                        state.shareFile = action.payload.file;
                    }
                    if (state.currentFileSettings && state.currentFileSettings.fileId === action.payload.file.fileId) {
                        state.currentFileSettings = {
                            ...state.currentFileSettings,
                            ...action.payload.file,
                        };
                    }
                    state.files = state.files?.map((f) => f.fileId === action.payload.file.fileId ? { ...f, ...action.payload.file } : f);
                    state.RecentUploads = state.RecentUploads?.map((f) => f.fileId === action.payload.file.fileId ? { ...f, ...action.payload.file } : f);
                    state.message = "Lifecycle updated";
                }
            })
            .addCase(replaceUploadedFile.fulfilled, (state, action) => {
                const updated = action.payload?.file;
                if (!updated?.fileId) return;
                state.files = state.files?.map((f) => f.fileId === updated.fileId ? { ...f, ...updated } : f);
                state.RecentUploads = state.RecentUploads?.map((f) => f.fileId === updated.fileId ? { ...f, ...updated } : f);
                state.uploadedFiles = state.uploadedFiles?.map((f) => f.fileId === updated.fileId ? { ...f, ...updated } : f);
                if (state.shareFile?.fileId === updated.fileId) {
                    state.shareFile = { ...state.shareFile, ...updated };
                }
                state.message = action.payload?.message || 'File replaced successfully';
				delete state.replaceProgressByFileId[updated.fileId];
            })
            .addCase(replaceUploadedFile.rejected, (state, action) => {
				const id = action.meta?.arg?.id;
				if (id) delete state.replaceProgressByFileId[id];
			})
            .addCase(removeFolder.fulfilled, (state, action) => {
                state.folderTree = state.folderTree.filter((f) => f.folderId !== action.payload?.folderId);
            })
            .addCase(removeFolderUniqueId.fulfilled, (state, action) => {
                state.folderTree = state.folderTree.filter((f) => f.folderId !== action.payload?.folderId);
            })
            .addCase(deleteBulk.fulfilled, (state, action) => {
				logger.info("Deleting files with IDs:", action.payload);
                action.payload?.ids.forEach((fileId) => {
                    state.RecentUploads = state.RecentUploads?.filter((f) => f.fileId !== fileId);
                });
				action.payload?.ids.forEach((fileId) => {
					state.files = state.files?.filter((f) => f.fileId !== fileId);
				})
                action.payload?.ids.forEach((fileId) => {
                    state.uploadedFiles = state.uploadedFiles?.filter((f) => f.fileId !== fileId);
                });
            })
            .addCase(deleteUploadUniqueBulk.fulfilled, (state, action) => {
                action.payload?.ids.forEach((fileId) => {
                    state.RecentUploads = state.RecentUploads?.filter((f) => f.fileId !== fileId);
                });
                action.payload?.ids.forEach((fileId) => {
                    state.uploadedFiles = state.uploadedFiles?.filter((f) => f.fileId !== fileId);
                });
            })
            .addCase(deleteUploads.fulfilled, (state, action) => {
				state.files = state.files?.filter((f) => f.fileId !== action.payload?.fileId);
                state.RecentUploads = state.RecentUploads?.filter((f) => f.fileId !== action.payload?.fileId);
                state.uploadedFiles = state.uploadedFiles?.filter((f) => f.fileId !== action.payload?.fileId);
				state.dropZoneFiles = state.dropZoneFiles?.filter((f) => f.fileId !== action.payload?.fileId);
            })
            .addCase(deleteUploadUnique.fulfilled, (state, action) => {
                state.RecentUploads = state.RecentUploads?.filter((f) => f.fileId !== action.payload?.fileId);
                state.uploadedFiles = state.uploadedFiles?.filter((f) => f.fileId !== action.payload?.fileId);
            })
            .addCase(mergeFileToZip.fulfilled, (state, action) => {
                state.message = action.payload?.message;
            })
            .addCase(mergeFileToZipUniqueId.fulfilled, (state, action) => {
                state.message = action.payload?.message;
            })
			
			.addCase(fetchDropZoneFiles.fulfilled, (state, action) => {
				state.dropZoneFiles = action.payload?.files;
				state.isLoading = false;
			})
			.addCase(fetchDropZoneFiles.rejected, (state, action) => {
				state.isLoading = false;
			})
			.addCase(fetchAllFolders.rejected, (state, action) => {
				state.isLoading = false;
			})
			.addCase(fetchRecentFoldersByUniqueId.rejected, (state) => {
				state.isLoading = false;
			});

        builder.addMatcher(isUploadsPending, (state) => {
            state.isLoading = true;
            state.error = null;
            state.message = null;
        });
        builder.addMatcher(isUploadsRejected, (state, action) => {
            state.isLoading = false;
            state.error = action.payload?.message;
            state.message = null;
            if (state.shareFile) state.shareFile = null;
        });
        builder.addMatcher(isUploadsFulfilled, (state) => {
            state.isLoading = false;
            state.error = null;
        });
    }
});

export const {
    clearError,
    clearMessage,
    clearDownloadingFile,
    clearSelectedFolder,
	clearCurrentFileSettings,
    removeFileById,
	clearRecentUploads,
    setReplaceProgress,
    clearReplaceProgress,
} = uploadsSlice.actions;

export const selectUploadsState = (state) => state.uploads;
export const selectRecentUploads = (state) => state.uploads.RecentUploads;

export default uploadsSlice.reducer;