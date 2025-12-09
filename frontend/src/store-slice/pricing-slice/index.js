import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axiosInstance from '../../utils/axiosInstance';

export const fetchPricingPlans = createAsyncThunk(
	'pricing/fetchPricingPlans',
	async () => {
		const { data } = await axiosInstance.get('/pricing/plans');
		return data.data;
	}
);

const initialState = {
	plans: [],
	loading: false,
	error: null,
	message: null,
};

const pricingSlice = createSlice({
	name: 'pricing',
	initialState,
	reducers: {
		clearError: (state) => { state.error = null; },
		clearMessage: (state) => { state.message = null; },
	},
	extraReducers: (builder) => {
		builder
		.addCase(fetchPricingPlans.pending, (state) => {
			state.loading = true;
			state.error = null;
		})
		.addCase(fetchPricingPlans.fulfilled, (state, action) => {
			state.loading = false;
			const plans = Array.isArray(action.payload) ? action.payload : [];
			state.plans = plans;
			state.message = 'Pricing plans fetched successfully';
		})
		.addCase(fetchPricingPlans.rejected, (state, action) => {
			state.loading = false;
			state.error = action.error?.message || 'Failed to fetch pricing plans';
		});
	},
});

export const { clearError, clearMessage } = pricingSlice.actions;
export default pricingSlice.reducer;