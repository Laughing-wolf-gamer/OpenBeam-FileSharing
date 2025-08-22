import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axiosInstance from "../../utils/axiosInstance";
import { handleError } from "../../utils/handleError";

const initialState = {
	isLoading: true,
	error: null,
	message: null,
	AverageFiles: null,
	AverageUser: null,
	AllUser: null,
	pagination: {
		page: 1,
		limit: 10,
		totalPages: 1,
	},
	AverageExpiresTime: null,
	DashboardChart: null,
};

const dashboardSlice = createSlice({
	name: 'dashboard',
	initialState,
	reducers: {
		clearError: (state) => {
			state.error = null;
		},
		clearMessage: (state) => {
			state.message = null;
		},
	},
	extraReducers: (builder) => {
		builder
			.addCase(getDashboardData.pending, (state) => {
				state.isLoading = true;
			})
			.addCase(getDashboardData.fulfilled, (state, action) => {
				state.isLoading = false;
				state.AverageExpiresTime = action.payload;
				state.message = action.payload?.message || null;
			})
			.addCase(getDashboardData.rejected, (state, action) => {
				state.isLoading = false;
				state.error = action.payload?.message;
			})

			.addCase(getDashboardChart.pending, (state) => {
				state.isLoading = true;
			})
			.addCase(getDashboardChart.fulfilled, (state, action) => {
				state.isLoading = false;
				state.DashboardChart = action.payload;
				state.message = action.payload?.message || null;
			})
			.addCase(getDashboardChart.rejected, (state, action) => {
				state.isLoading = false;
				state.error = action.payload?.message;
			})

			.addCase(getDashboardUser.pending, (state) => {
				state.isLoading = true;
			})
			.addCase(getDashboardUser.fulfilled, (state, action) => {
				state.isLoading = false;
				state.AllUser = action.payload?.users;
				state.pagination = action.payload?.pagination || null;
				state.message = action.payload?.message || null;
			})
			.addCase(getDashboardUser.rejected, (state, action) => {
				state.isLoading = false;
				state.error = action.payload?.message;
			})

			.addCase(getAverageUser.pending, (state) => {
				state.isLoading = true;
			})
			.addCase(getAverageUser.fulfilled, (state, action) => {
				state.isLoading = false;
				state.AverageUser = action.payload;
				state.message = action.payload?.message || null;
			})
			.addCase(getAverageUser.rejected, (state, action) => {
				state.isLoading = false;
				state.error = action.payload?.message;
			})

			.addCase(getAverageFiles.pending, (state) => {
				state.isLoading = true;
			})
			.addCase(getAverageFiles.fulfilled, (state, action) => {
				state.isLoading = false;
				state.AverageFiles = action.payload;
				state.message = action.payload?.message || null;
			})
			.addCase(getAverageFiles.rejected, (state, action) => {
				state.isLoading = false;
				state.error = action.payload?.message;
			});
	},
});

// Thunks
export const getDashboardData = createAsyncThunk(
	'dashboard/getDashboardData',
	async (_, { rejectWithValue }) => {
		try {
			const res = await axiosInstance.get('/admin/dashboard/dashboard-average-expireTime');
			return res.data;
		} catch (error) {
			return rejectWithValue(handleError(error));
		}
	}
);

export const getDashboardChart = createAsyncThunk(
	'dashboard/getDashboardChart',
	async (_, { rejectWithValue }) => {
		try {
			const res = await axiosInstance.get('/admin/dashboard/dashboard-chart');
			return res.data;
		} catch (error) {
			return rejectWithValue(handleError(error));
		}
	}
);

export const getDashboardUser = createAsyncThunk(
	'dashboard/getDashboardUser',
	async ({ page = 1, limit = 10}, { rejectWithValue }) => {
		try {
			let url = window.location.href
			let link = url.includes('?') ? `?${url.split("?")[1]}&limit=${limit}&page=${page}` : `?limit=${limit}&page=${page}`;
			const res = await axiosInstance.get(`/admin/dashboard/dashboard-user${link}`);
			return res.data;
		} catch (error) {
			return rejectWithValue(handleError(error));
		}
	}
);

export const getAverageUser = createAsyncThunk(
	'dashboard/getAverageUser',
	async (_, { rejectWithValue }) => {
		try {
			const res = await axiosInstance.get('/admin/dashboard/average-user');
			return res.data;
		} catch (error) {
			return rejectWithValue(handleError(error));
		}
	}
);

export const getAverageFiles = createAsyncThunk(
	'dashboard/getAverageFiles',
	async (_, { rejectWithValue }) => {
		try {
			const res = await axiosInstance.get('/admin/dashboard/average-file');
			return res.data;
		} catch (error) {
			return rejectWithValue(handleError(error));
		}
	}
);

export const { clearError, clearMessage } = dashboardSlice.actions;
export default dashboardSlice.reducer;
