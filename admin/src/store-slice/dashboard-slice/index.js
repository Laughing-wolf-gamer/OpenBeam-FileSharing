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
	singleUser:null,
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
		clearSingleUser: (state) => {
			state.singleUser = null;
		}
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
			})

			.addCase(getSingleUser.pending, (state) => {
				state.isLoading = true;
			})
			.addCase(getSingleUser.fulfilled, (state, action) => {
				state.isLoading = false;
				state.singleUser = action.payload?.user;
				state.message = action.payload?.message || null;
			})
			.addCase(getSingleUser.rejected, (state, action) => {
				state.isLoading = false;
				state.error = action.payload?.message;
			}).addCase(deleteUserById.pending, (state) => {
				state.isLoading = true;
			}).addCase(deleteUserById.fulfilled, (state, action) => {
				state.isLoading = false;
				state.message = action.payload?.message || null;
				state.AllUser = state.AllUser?.filter(user => user._id !== action.payload?.userId);
			}).addCase(deleteUserById.rejected, (state, action) => {
				state.isLoading = false;
				state.error = action.payload?.message;
			}).addCase(banUserById.pending, (state) => {
				state.isLoading = true;
			}).addCase(banUserById.fulfilled, (state, action) => {
				state.isLoading = false;
				state.message = action.payload?.message || null;
				state.AllUser = state.AllUser?.map(user =>
					user._id === action.payload?.userId ? { ...user, isBanned: action.payload?.isBanned } : user
				);
			}).addCase(banUserById.rejected, (state, action) => {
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

export const getSingleUser = createAsyncThunk(
	'dashboard/getSingleUser',
	async (id, { rejectWithValue }) => {
		try {
			const res = await axiosInstance.get(`/admin/dashboard/fetch-user-id/${id}`);
			return res.data;
		} catch (error) {
			return rejectWithValue(handleError(error));
		}
	}
);

export const deleteUserById = createAsyncThunk(
	'dashboard/deleteUserById',
	async (id, { rejectWithValue }) => {
		try {
			const res = await axiosInstance.delete(`/admin/dashboard/user/${id}`);
			return res.data;
		} catch (error) {
			return rejectWithValue(handleError(error));
		}
	}
);

export const banUserById = createAsyncThunk(
	'dashboard/banUserById',
	async (id, { rejectWithValue }) => {
		try {
			const res = await axiosInstance.patch(`/admin/dashboard/user-ban/${id}`);
			return res.data;
		} catch (error) {
			return rejectWithValue(handleError(error));
		}
	}
);

export const trySendMail = createAsyncThunk(
	'dashboard/trySendMail',
	async (emailData, { rejectWithValue }) => {
		try {
			const res = await axiosInstance.post('/admin/dashboard/send-email', emailData);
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

export const { clearError, clearMessage,clearSingleUser } = dashboardSlice.actions;
export default dashboardSlice.reducer;
