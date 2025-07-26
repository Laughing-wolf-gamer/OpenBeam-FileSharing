import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios"
import { BASE_URL, headerConfig } from "../../config";

const initialState = {
	isLoading:true,
	error: null,
	message: null,
	LegalSettings:null,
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
			state.LegalSettings = action.payload?.legalSettings
		})
        .addCase(updateLegalSettingContent.pending, (state, action) => {
            state.isLoading = true;
            state.error = null;
        })
        .addCase(updateLegalSettingContent.rejected, (state, action) => {
            state.isLoading = false;
            state.error = action.payload?.message;
        })
        .addCase(updateLegalSettingContent.fulfilled, (state, action) => {
            state.isLoading = false;
            state.error = null;
            state.message = action.payload?.message;
            state.LegalSettings = action.payload?.legalSettings;
        })
	},
});

export const fetchLegalSettings = createAsyncThunk(
	'/legal/all', // Action type
	async (_, { rejectWithValue }) => {
		try {
			const response = await axios.get(`${BASE_URL}/legal/full-legal-data`,headerConfig());
			return response.data; // On success, return the response data (user details, token, etc.)
		} catch (error) {
			// If an error occurs, reject the action with error response data
			return rejectWithValue(error.response ? error.response.data : 'An error occurred');
		}
	}
);

export const updateLegalSettingContent = createAsyncThunk(
    '/legal/update', // Action type
    async (data, { rejectWithValue }) => {
        try {
            const response = await axios.patch(`${BASE_URL}/legal/update-legal`, data, headerConfig());
            return response.data; // On success, return the response data (user details, token, etc.)
        } catch (error) {
            // If an error occurs, reject the action with error response data
            return rejectWithValue(error.response? error.response.data : 'An error occurred');
        }
    }
)



export const {clearError,clearMessage} = homePageSlice.actions
export default homePageSlice.reducer