import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { BASE_URL } from "../../config";
import logger from "../../utils/logger.utils";
import axiosInstance from "../../utils/axiosInstance";

const initialState = {
	isLoading:true,
	error: null,
	message: null,
	ContactForm:null,
}

const contactManagement = createSlice({
	name: 'contact-management',
	initialState,
	reducers: {
		clearError: (state, action) => {
			state.error = null;
		},
		clearMessage: (state, action) => {
			state.message = null;
		}
	},
	extraReducers: (builder) => {
		builder.addCase(fetchContactUsFormData.pending, (state, action) => {
			state.isLoading = true;
			state.error = null;
		})
		.addCase(fetchContactUsFormData.rejected, (state, action) => {
			state.error = action.payload?.message;
			state.isLoading = false;
		})
		.addCase(fetchContactUsFormData.fulfilled, (state,action) => {
			state.isLoading = false;
			state.error = null;
			state.message = action.payload?.message;
			state.ContactForm = action.payload?.formFields
			logger.info('Fetched contact form data successfully',action.payload);
		})
	},
});

export const fetchContactUsFormData = createAsyncThunk(
	'/contact-management/form', // Action type
	async (_, { rejectWithValue }) => {
		try {
			const response = await axiosInstance.get(`${BASE_URL}/contact-management/contact-form`);
			return response.data; // On success, return the response data (user details, token, etc.)
		} catch (error) {
			logger.error('Error fetching contact form data:', error);
			return rejectWithValue(error.response ? error.response.data : 'An error occurred');
		}
	}
);
export const createNewSubmission = createAsyncThunk(
	'/contact-management/submission', // Action type
	async (data, { rejectWithValue }) => {
		try {
			const response = await axiosInstance.post(`${BASE_URL}/contact-management/submit-new-form`,data);
			return response.data; // On success, return the response data (user details, token, etc.)
		} catch (error) {
			logger.error('Error submitting contact form:', error);
			return rejectWithValue(error.response ? error.response.data : 'An error occurred');
		}
	}
);




export const {clearError,clearMessage} = contactManagement.actions
export default contactManagement.reducer