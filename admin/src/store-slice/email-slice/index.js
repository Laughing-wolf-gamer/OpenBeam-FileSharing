import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axiosInstance from "../../utils/axiosInstance";
import { handleError } from "../../utils/handleError";

const initialState = {
	isLoading: true,
	error: null,
	message: null,
};

const emailSlice = createSlice({
	name: 'admin-emails',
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
			.addCase(adminSendEmail.pending, (state) => {
				state.isLoading = true;
			})
			.addCase(adminSendEmail.fulfilled, (state, action) => {
				state.isLoading = false;
				state.message = action.payload?.message || null;
			})
			.addCase(adminSendEmail.rejected, (state, action) => {
				state.isLoading = false;
				state.error = action.payload?.message;
			})

	},
});

// Thunks
export const adminSendEmail = createAsyncThunk(
	'dashboard/getDashboardData',
	async (data, { rejectWithValue }) => {
		try {
			const res = await axiosInstance.post('/admin/admin/email/send',data);
			return res.data;
		} catch (error) {
			return rejectWithValue(handleError(error));
		}
	}
);


export const { clearError, clearMessage } = emailSlice.actions;
export default emailSlice.reducer;
