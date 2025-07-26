import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios"
import { BASE_URL, headerConfig } from "../../config";

const initialState = {
	isLoading:true,
	error: null,
	message: null,
	privacyPolicyMeta:null,
	privacyPolicySections:[],
	termsMeta:null,
	termsSections:[],
	contactFormMeta:null,
}

const homePageSlice = createSlice({
	name: 'legal',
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
		builder.addCase(fetchLegalSettings.pending, (state, action) => {
			state.isLoading = true;
			state.error = null;
		})
		.addCase(fetchLegalSettings.rejected, (state, action) => {
			state.error = action.payload?.message;
			state.isLoading = false;
		})
		.addCase(fetchLegalSettings.fulfilled, (state,action) => {
			state.isLoading = false;
			state.error = null;
			state.message = action.payload?.message;
			const{
				privacyPolicyMeta,
				privacyPolicySections,
				contactFormMeta,
				termsMeta,
				termsSections,
			} = action.payload?.legalSettings;
			state.privacyPolicyMeta = privacyPolicyMeta;
			state.privacyPolicySections = privacyPolicySections;
			state.termsMeta = termsMeta;
			state.termsSections = termsSections;
			state.contactFormMeta = contactFormMeta;
		})
	},
});

export const fetchLegalSettings = createAsyncThunk(
	'/legal/all', // Action type
	async (_, { rejectWithValue }) => {
		try {
			const response = await axios.get(`${BASE_URL}/legal/full-legal-data`);
			return response.data; // On success, return the response data (user details, token, etc.)
		} catch (error) {
			// If an error occurs, reject the action with error response data
			return rejectWithValue(error.response ? error.response.data : 'An error occurred');
		}
	}
);


export const {clearError,clearMessage} = homePageSlice.actions
export default homePageSlice.reducer