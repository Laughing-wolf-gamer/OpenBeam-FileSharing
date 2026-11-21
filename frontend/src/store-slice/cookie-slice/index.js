import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { updateConsentForAnalytics } from '../../utils/analytics';
import axiosInstance from '../../utils/axiosInstance';


export const fetchCookieConsentStatus = createAsyncThunk(
	'cookie-Consent/fetchStatus',
	async (_, { rejectWithValue }) => {
		try {
			/* const res = await fetch(`${BASE_URL}/cookie-consent/status`, { credentials:'include' });
			if(!res.ok) throw new Error('Failed to load consent status');
			return await res.json(); */
			const response = await axiosInstance.get('/cookie-consent/status');
			return response.data;
		} catch (e){
			return rejectWithValue(e.response ? e.response.data : 'An error occurred');
		}
	}
);

export const saveCookieConsent = createAsyncThunk(
	'cookie-Consent/save',
	async ({ preferences, version }, { rejectWithValue }) => {
		try {
			const response = await axiosInstance.post('/cookie-consent/save', {
				preferences,
				version
			});
			return response.data;
		} catch (e){
			return rejectWithValue(e.response ? e.response.data : 'An error occurred');
		}
	}
);


export const withdrawCookieConsent = createAsyncThunk(
	'cookie-Consent/withdraw',
	async ({ version }, { rejectWithValue }) => {
		try {
			const response = await axiosInstance.post('/cookie-consent/withdraw', {
				version
			});
			return response.data;
		} catch (e){
			return rejectWithValue(e.response ? e.response.data : 'An error occurred');
		}
	}
);

const cookieSlice = createSlice({
	name:'cookie-Consent',
	initialState:{
		loading:false,
		error:null,
		saving:false,
		consent:null,
		version:null,
		preferences:{},
		withdrawProcessing:false,
		lastSaved:null,
	},
	reducers:{},
	extraReducers:(builder)=>{
		builder
			.addCase(fetchCookieConsentStatus.pending, (state)=>{ state.loading=true; state.error=null; })
			.addCase(fetchCookieConsentStatus.fulfilled, (state, action)=>{
				state.loading=false;
				state.version = action.payload.version || action.payload?.consent?.version || null;
				if(action.payload.consent){
					state.consent = action.payload.consent;
					state.preferences = action.payload.consent.preferences || {};
					updateConsentForAnalytics(state.consent.withdrawn ? { analytics: false, marketing: false } : state.preferences, state.version);
				} else {
					state.consent = null;
					state.preferences = {};
					updateConsentForAnalytics({ analytics: false, marketing: false }, state.version);
				}
			})
			.addCase(fetchCookieConsentStatus.rejected, (state, action)=>{ state.loading=false; state.error=action.payload || action.error.message; })
			.addCase(saveCookieConsent.pending, (state)=>{ state.saving=true; state.error=null; })
			.addCase(saveCookieConsent.fulfilled, (state, action)=>{
				state.saving=false;
				if(action.payload?.consent){
					state.consent = action.payload.consent;
					state.preferences = action.payload.consent.preferences || {};
					state.lastSaved = Date.now();
					updateConsentForAnalytics(state.preferences, state.consent.version);
				}
			})
			.addCase(saveCookieConsent.rejected, (state, action)=>{ state.saving=false; state.error=action.payload || action.error.message; })
			.addCase(withdrawCookieConsent.pending, (state)=>{ state.withdrawProcessing=true; state.error=null; })
			.addCase(withdrawCookieConsent.fulfilled, (state)=>{ state.withdrawProcessing=false; state.consent = { ...state.consent, withdrawn:true }; state.preferences = {}; updateConsentForAnalytics({ analytics: false, marketing: false }, state.version); })
			.addCase(withdrawCookieConsent.rejected, (state, action)=>{ state.withdrawProcessing=false; state.error=action.payload || action.error.message; })
	}
});

export default cookieSlice.reducer;
