import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios"
import { BASE_URL, headerConfig } from "../../config";

const initialState = {
	isLoading:true,
	error: null,
	message: null,
	ContactForm:null,
	ContactFormSubmission:null,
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
			state.ContactForm = action.payload?.legalSettings
		})
        .addCase(fetchContactFormSubmission.pending,(state)=>{
            state.isLoading = true;
            state.error = null;
            state.message = null;
        })
        .addCase(fetchContactFormSubmission.rejected,(state,action)=>{
            state.isLoading = false;
            state.error = action?.payload?.message;
            state.message = null;
        })
        .addCase(fetchContactFormSubmission.fulfilled,(state,action)=>{
            state.isLoading = false;
            state.message = action?.payload?.message
            state.error = null;
            state.ContactFormSubmission = action?.payload?.submissions
        })
        .addCase(updateContactUsForm.pending, (state, action) => {
            state.isLoading = true;
            state.error = null;
        })
        .addCase(updateContactUsForm.rejected, (state, action) => {
            state.isLoading = false;
            state.error = action.payload?.message;
        })
        .addCase(updateContactUsForm.fulfilled, (state, action) => {
            state.isLoading = false;
            state.error = null;
            state.message = action.payload?.message;
            state.ContactForm = action.payload?.formFields;
        })
        .addCase(updateSubmission.pending,(state)=>{
            state.isLoading = true;
            state.error = null;
            state.message = null;
        })
        .addCase(updateSubmission.rejected,(state,action)=>{
            state.isLoading = false;
            state.error = action?.payload?.message;
            state.message = null;
        })
        .addCase(updateSubmission.fulfilled,(state,action)=>{
            state.isLoading = false;
            state.message = action?.payload?.message;
            state.error = null;
            state.ContactFormSubmission = action?.payload?.submissions;
        })
	},
});

export const fetchContactUsFormData = createAsyncThunk(
	'/contact-management/form', // Action type
	async (_, { rejectWithValue }) => {
		try {
			const response = await axios.get(`${BASE_URL}/contact-management/contact-form`,headerConfig());
			return response.data; // On success, return the response data (user details, token, etc.)
		} catch (error) {
			// If an error occurs, reject the action with error response data
			return rejectWithValue(error.response ? error.response.data : 'An error occurred');
		}
	}
);

export const fetchContactFormSubmission = createAsyncThunk(
	'/contact-management/submission', // Action type
	async (_, { rejectWithValue }) => {
		try {
			const response = await axios.get(`${BASE_URL}/contact-management/contact-submission`,headerConfig());
			return response.data; // On success, return the response data (user details, token, etc.)
		} catch (error) {
			// If an error occurs, reject the action with error response data
			return rejectWithValue(error.response ? error.response.data : 'An error occurred');
		}
	}
);

export const updateContactUsForm = createAsyncThunk(
    '/contact-management/form/update', // Action type
    async (data, { rejectWithValue }) => {
        try {
            const response = await axios.patch(`${BASE_URL}/contact-management/update-contact-form`, data, headerConfig());
            return response.data; // On success, return the response data (user details, token, etc.)
        } catch (error) {
            // If an error occurs, reject the action with error response data
            return rejectWithValue(error.response? error.response.data : 'An error occurred');
        }
    }
)

export const updateSubmission = createAsyncThunk(
    '/contact-management/submission/update', // Action type
    async ({submissionsId,data}, { rejectWithValue }) => {
        try {
            const response = await axios.patch(`${BASE_URL}/contact-management/update-submission/${submissionsId}`, data, headerConfig());
            return response.data; // On success, return the response data (user details, token, etc.)
        } catch (error) {
            // If an error occurs, reject the action with error response data
            return rejectWithValue(error.response? error.response.data : 'An error occurred');
        }
    }
)




export const {clearError,clearMessage} = contactManagement.actions
export default contactManagement.reducer