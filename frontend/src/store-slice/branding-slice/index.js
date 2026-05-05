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
export const fetchAllFilesBrandingPresets = createAsyncThunk(
	'branding/fetchAllFilesBrandingPresets',
	async (_, { rejectWithValue }) => {
		try {
			const { data } = await axiosInstance.get(`/branding/preset`);
			return data;
		} catch (err) {
			logger.error('Error fetching file branding presets:', err);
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
		allFilesPresets: [],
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
			state.preset = action.payload;
		})
		.addCase(createBrandingPreset.rejected, (state, action) => {
			state.loading = false;
			state.error = action?.payload?.message || 'An error occurred';
		})
		.addCase(fetchBrandingPreset.pending, state => {
			state.error = null;
		})
		.addCase(fetchBrandingPreset.fulfilled, (state, action) => {
			state.preset = action.payload?.preset;
		})
		.addCase(fetchBrandingPreset.rejected, (state, action) => {
			state.error = action.payload?.message;
		})
		.addCase(fetchAllFilesBrandingPresets.pending, state => {
			state.error = null;
			state.allFilesPresets = [];
		})
		.addCase(fetchAllFilesBrandingPresets.fulfilled, (state, action) => {
			logger.info(`Fetched ${action.payload?.presets?.length || 0} branding presets for file`);
			state.allFilesPresets = action.payload?.presets || [];
		})
	}
});
export const { resetBranding } = brandingSlice.actions;
export default brandingSlice.reducer;