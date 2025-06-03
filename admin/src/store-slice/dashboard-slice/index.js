import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios"
import { BASE_URL, headerConfig } from "../../config";


const initialState = {
	isLoading:true,
	error: null,
	message: null,
	AverageFiles:null,
	AverageUser:null,
	AllUser:null,
	AverageExpiresTime:null,
	DashboardChart:null,
}

const dashboardSlice = createSlice({
	name: 'dashboard',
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
		builder.addCase(getDashboardData.pending, (state, action) => {
			state.isLoading = true;
			state.error = null;
		})
		.addCase(getDashboardData.rejected, (state, action) => {
			console.log("Error Occurred: ",action.payload);
			state.error = action.payload?.message;
			state.isLoading = false;
		})
		.addCase(getDashboardData.fulfilled, (state,action) => {
			state.isLoading = false;
			state.error = null;
			state.message = action.payload?.message;
			state.AverageExpiresTime = action.payload
		}).addCase(getDashboardChart.pending, (state, action) => {
			state.isLoading = true;
			state.error = null;
		}).addCase(getDashboardChart.rejected, (state, action) => {
			console.log("Error Occurred: ",action.payload);
			state.error = action.payload?.message;
			state.isLoading = false;
		}).addCase(getDashboardChart.fulfilled, (state,action) => {
			state.isLoading = false;
			state.error = null;
			state.message = action.payload?.message;
			state.DashboardChart = action.payload
		}).addCase(getDashboardUser.pending, (state, action) => {
			state.isLoading = true;
			state.error = null;
		}).addCase(getDashboardUser.rejected, (state, action) => {
			console.log("Error Occurred: ",action.payload);
			state.error = action.payload?.message;
			state.isLoading = false;
		}).addCase(getDashboardUser.fulfilled, (state,action) => {
			state.isLoading = false;
			state.error = null;
			state.message = action.payload?.message;
			state.AllUser = action.payload
		}).addCase(getAverageUser.pending, (state, action) => {
			state.isLoading = true;
			state.error = null;
		}).addCase(getAverageUser.rejected, (state, action) => {
			console.log("Error Occurred: ",action.payload);
			state.error = action.payload?.message;
			state.isLoading = false;
		}).addCase(getAverageUser.fulfilled, (state,action) => {
			state.isLoading = false;
			state.error = null;
			state.message = action.payload?.message;
			state.AverageUser = action.payload
		}).addCase(getAverageFiles.pending, (state, action) => {
			state.isLoading = true;
			state.error = null;
		}).addCase(getAverageFiles.rejected, (state, action) => {
			console.log("Error Occurred: ",action.payload);
			state.error = action.payload?.message;
			state.isLoading = false;
		}).addCase(getAverageFiles.fulfilled, (state,action) => {
			state.isLoading = false;
			state.error = null;
			state.message = action.payload?.message;
			state.AverageFiles = action.payload
		})
	},
});

export const getDashboardData = createAsyncThunk(
	'/dashboard/get-dashboard', // Action type
	async (data, { rejectWithValue }) => {
		try {
			const response = await axios.get(`${BASE_URL}/admin/dashboard/dashboard-average-expireTime`,headerConfig());
			return response.data; // On success, return the response data (user details, token, etc.)
		} catch (error) {
			// If an error occurs, reject the action with error response data
			return rejectWithValue(error.response ? error.response.data : 'An error occurred');
		}
	}
);

export const getDashboardChart = createAsyncThunk(
	'/dashboard/get-dashboard-chart', // Action type
	async (_, { rejectWithValue }) => {
		try {
			const response = await axios.get(`${BASE_URL}/admin/dashboard/dashboard-chart`,headerConfig());
			return response.data; // On success, return the response data (user details, token, etc.)
		} catch (error) {
			// If an error occurs, reject the action with error response data
			return rejectWithValue(error.response ? error.response.data : 'An error occurred');
		}
	}
);
export const getDashboardUser = createAsyncThunk(
	'/dashboard/get-dashboard-user', // Action type
	async ({page,limit,keyWord}, { rejectWithValue }) => {
		try {
			const response = await axios.get(`${BASE_URL}/admin/dashboard/dashboard-user?page=${page}&limit=${limit}&keyWord=${keyWord}`,headerConfig());
			return response.data; // On success, return the response data (user details, token, etc.)
		} catch (error) {
			// If an error occurs, reject the action with error response data
			return rejectWithValue(error.response ? error.response.data : 'An error occurred');
		}
	}
);

export const getAverageUser = createAsyncThunk(
	'/dashboard/get-average-user', // Action type
	async (_, { rejectWithValue }) => {
		try {
			const response = await axios.get(`${BASE_URL}/admin/dashboard/average-user`,headerConfig());
			return response.data; // On success, return the response data (user details, token, etc.)
		} catch (error) {
			// If an error occurs, reject the action with error response data
			return rejectWithValue(error.response ? error.response.data : 'An error occurred');
		}
	}
);
export const getAverageFiles = createAsyncThunk(
	'/dashboard/get-average-files', // Action type
	async (_, { rejectWithValue }) => {
		try {
			const response = await axios.get(`${BASE_URL}/admin/dashboard/average-file`,headerConfig());
			return response.data; // On success, return the response data (user details, token, etc.)
		} catch (error) {
			// If an error occurs, reject the action with error response data
			return rejectWithValue(error.response ? error.response.data : 'An error occurred');
		}
	}
);



export const {clearError,clearMessage} = dashboardSlice.actions
export default dashboardSlice.reducer