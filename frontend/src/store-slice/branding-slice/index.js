import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axiosInstance from '../../utils/axiosInstance';
import logger from '../../utils/logger.utils';

// Async thunk to create branding preset
export const createBrandingPreset = createAsyncThunk(
	'branding/createBrandingPreset',
	async (formData, { rejectWithValue }) => {
		try {
			const { data } = await axiosInstance.post('/branding/preset', formData);
			return data;
		} catch (err) {
			return rejectWithValue(err.response?.data || { message: err.message });
		}
	}
);

// Async thunk to fetch branding preset by ID
export const fetchBrandingPreset = createAsyncThunk(
	'branding/fetchBrandingPreset',
	async (id, { rejectWithValue }) => {
		try {
			const { data } = await axiosInstance.get(`/branding/preset/${id}`);
			return data;
		} catch (err) {
			return rejectWithValue(err.response?.data || { message: err.message });
		}
	}
);

const brandingSlice = createSlice({
	name: 'branding',
	initialState: {
		preset: null,
		loading: false,
		error: null,
	},
	reducers: {
		resetBranding: state => {
			state.preset = null;
			state.loading = false;
			state.error = null;
		}
	},
	extraReducers: builder => {
		builder
		.addCase(createBrandingPreset.pending, state => {
			state.loading = true;
			state.error = null;
		})
		.addCase(createBrandingPreset.fulfilled, (state, action) => {
			state.loading = false;
			logger.log('Branding preset created:', action.payload);
			state.preset = action.payload;
		})
		.addCase(createBrandingPreset.rejected, (state, action) => {
			state.loading = false;
			logger.log('Error fetching branding preset:', action.payload);
			state.error = action?.payload?.message || 'An error occurred';
		})
		.addCase(fetchBrandingPreset.pending, state => {
			state.loading = true;
			state.error = null;
		})
		.addCase(fetchBrandingPreset.fulfilled, (state, action) => {
			state.loading = false;
			state.preset = action.payload?.preset;
		})
		.addCase(fetchBrandingPreset.rejected, (state, action) => {
			state.loading = false;
			logger.log('Error fetching branding preset:', action.payload);
			state.error = action.payload?.message;
		});
	}
});
export const { resetBranding } = brandingSlice.actions;
export default brandingSlice.reducer;