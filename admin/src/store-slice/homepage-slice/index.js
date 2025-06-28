import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios"
import { BASE_URL, headerConfig } from "../../config";

const initialState = {
	isLoading:true,
	error: null,
	message: null,
	HomePageContent:null,
}

const homePageSlice = createSlice({
	name: 'homePage',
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
		builder.addCase(fetchHomePageContent.pending, (state, action) => {
			state.isLoading = true;
			state.error = null;
		})
		.addCase(fetchHomePageContent.rejected, (state, action) => {
			state.error = action.payload?.message;
			state.isLoading = false;
		})
		.addCase(fetchHomePageContent.fulfilled, (state,action) => {
			state.isLoading = false;
			state.error = null;
			state.message = action.payload?.message;
			state.HomePageContent = action.payload?.homePageData
		})
        .addCase(updateHomePageContent.pending, (state, action) => {
            state.isLoading = true;
            state.error = null;
        })
        .addCase(updateHomePageContent.rejected, (state, action) => {
            state.isLoading = false;
            state.error = action.payload?.message;
        })
        .addCase(updateHomePageContent.fulfilled, (state, action) => {
            state.isLoading = false;
            state.error = null;
            state.message = action.payload?.message;
            state.HomePageContent = action.payload?.homePageData;
        })
	},
});

export const fetchHomePageContent = createAsyncThunk(
	'/homePage/all', // Action type
	async (_, { rejectWithValue }) => {
		try {
			const response = await axios.get(`${BASE_URL}/homepage`,headerConfig());
			return response.data; // On success, return the response data (user details, token, etc.)
		} catch (error) {
			// If an error occurs, reject the action with error response data
			return rejectWithValue(error.response ? error.response.data : 'An error occurred');
		}
	}
);

export const updateHomePageContent = createAsyncThunk(
    '/homePage/update', // Action type
    async (data, { rejectWithValue }) => {
        try {
            const response = await axios.patch(`${BASE_URL}/homepage/update-home-page`, data, headerConfig());
            return response.data; // On success, return the response data (user details, token, etc.)
        } catch (error) {
            // If an error occurs, reject the action with error response data
            return rejectWithValue(error.response? error.response.data : 'An error occurred');
        }
    }
)



export const {clearError,clearMessage} = homePageSlice.actions
export default homePageSlice.reducer