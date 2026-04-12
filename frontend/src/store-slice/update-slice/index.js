import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import axiosInstance from '../../utils/axiosInstance';

// Thunks
export const fetchLatestUpdate = createAsyncThunk(
	'updates/fetchLatest',
	async (_, { rejectWithValue }) => {
		try {
			const res = await axiosInstance.get('/updates/latest');
			return res.data?.data || null;
		} catch (error) {
			const msg = error.response?.data?.message || error.message || 'Failed to fetch latest update';
			return rejectWithValue({ message: msg });
		}
	}
);

export const fetchAllUpdates = createAsyncThunk(
	'updates/fetchAll',
	async ({ published } = {}, { rejectWithValue }) => {
		try {
			const params = published === undefined ? '' : `?published=${published}`;
			const res = await axiosInstance.get(`/updates${params}`);
			return res.data?.data || [];
		} catch (error) {
			const msg = error.response?.data?.message || error.message || 'Failed to fetch updates';
			return rejectWithValue({ message: msg });
		}
	}
);

export const createUpdate = createAsyncThunk(
	'updates/create',
	async (payload, { rejectWithValue }) => {
		try {
			const res = await axiosInstance.post('/updates', payload);
			return res.data?.data;
		} catch (error) {
			const msg = error.response?.data?.message || error.message || 'Failed to create update';
			return rejectWithValue({ message: msg });
		}
	}
);

export const patchUpdate = createAsyncThunk(
	'updates/patch',
	async ({ id, data }, { rejectWithValue }) => {
		try {
			const res = await axiosInstance.patch(`/updates/${id}`, data);
			return res.data?.data;
		} catch (error) {
			const msg = error.response?.data?.message || error.message || 'Failed to update entry';
			return rejectWithValue({ message: msg });
		}
	}
);

export const deleteUpdate = createAsyncThunk(
	'updates/delete',
	async (id, { rejectWithValue }) => {
		try {
			await axiosInstance.delete(`/updates/${id}`);
			return id;
		} catch (error) {
			const msg = error.response?.data?.message || error.message || 'Failed to delete update';
			return rejectWithValue({ message: msg });
		}
	}
);

const initialState = {
	latest: null,
	list: [],
	isLoadingLatest: false,
	isLoadingList: false,
	error: null,
};

const updatesSlice = createSlice({
	name: 'updates',
	initialState,
	reducers: {
		clearUpdatesError(state) {
			state.error = null;
		},
	},
	extraReducers: (builder) => {
		builder
			.addCase(fetchLatestUpdate.pending, (state) => {
				state.isLoadingLatest = true;
				state.error = null;
			})
			.addCase(fetchLatestUpdate.fulfilled, (state, action) => {
				state.isLoadingLatest = false;
				state.latest = action.payload;
			})
			.addCase(fetchLatestUpdate.rejected, (state, action) => {
				state.isLoadingLatest = false;
				state.error = action.payload?.message || action.error.message;
			})
			.addCase(fetchAllUpdates.pending, (state) => {
				state.isLoadingList = true;
				state.error = null;
			})
			.addCase(fetchAllUpdates.fulfilled, (state, action) => {
				state.isLoadingList = false;
				state.list = action.payload;
			})
			.addCase(fetchAllUpdates.rejected, (state, action) => {
				state.isLoadingList = false;
				state.error = action.payload?.message || action.error.message;
			})
			.addCase(createUpdate.fulfilled, (state, action) => {
				if (action.payload) state.list.unshift(action.payload);
			})
			.addCase(patchUpdate.fulfilled, (state, action) => {
				const updated = action.payload;
				if (!updated?._id) return;
				state.list = state.list.map((u) => (u._id === updated._id ? updated : u));
				if (state.latest && state.latest._id === updated._id) {
					state.latest = updated;
				}
			})
			.addCase(deleteUpdate.fulfilled, (state, action) => {
				const id = action.payload;
				state.list = state.list.filter((u) => u._id !== id);
				if (state.latest && state.latest._id === id) {
					state.latest = null;
				}
			});
	},
});

export const { clearUpdatesError } = updatesSlice.actions;

export const selectUpdatesState = (state) => state.updates;
export const selectLatestUpdate = (state) => state.updates.latest;

export default updatesSlice.reducer;

