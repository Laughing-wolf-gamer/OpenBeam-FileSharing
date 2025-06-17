import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios"
import { BASE_URL, headerConfig} from "../../config";


const initialState = {
    isLoading:false,
    subscriptions:[],
    currentSubscription: null,
    error: null,
    message: null
}

const subscribeSlice = createSlice({
    name: 'subscriptions',
    initialState,
    reducers: {
        clearError: (state, action) => {
            state.error = null;
        },
        clearMessage: (state, action) => {
            state.message = null;
        },
    },
    extraReducers: (builder) => {
        builder.addCase(purchaseSubscriptions.pending, (state, action) => {
            state.isLoading = true;
            state.subscriptions = [];
            state.currentSubscription = null;
            state.error = null;
        }).addCase(purchaseSubscriptions.rejected, (state, action) => {
            state.error = action.payload?.message;
            state.isLoading = false;
            state.subscriptions = [];
            state.currentSubscription = null;
        }).addCase(purchaseSubscriptions.fulfilled, (state,action) => {
            state.isLoading = false;
            state.error = null;
            state.message = action.payload?.message;
            state.subscriptions = action.payload.subscriptions;
        }).addCase(fetchSubscriptionByid.pending,(state, action) => {
            state.isLoading = true;
            state.currentSubscription = null;
            state.error = null;
        }).addCase(fetchSubscriptionByid.rejected, (state, action) => {
            console.log("Error Occurred: ",action.payload);
            state.error = action.payload?.message;
            state.isLoading = false;
        }).addCase(fetchSubscriptionByid.fulfilled, (state, action) => {
            state.isLoading = false;
            state.error = null;
            state.message = action.payload?.message;
            state.currentSubscription = action.payload.subscription;
        })
        .addCase(getUserSubscription.pending, (state, action) => {
            state.isLoading = true;
            state.isAuthenticated = false;
            state.error = null;
        }).addCase(getUserSubscription.rejected, (state, action) => {
            console.log("Error Occurred: ",action.payload);
            state.error = action.payload?.message;
            state.isLoading = false;
        }).addCase(getUserSubscription.fulfilled, (state,action) => {
            state.isLoading = false;
            state.error = null;
            state.message = action.payload?.message;
        }).addCase(purchaseSubscriptions.pending, (state, action) => {
            state.isLoading = true;
            state.error = null;
        }).addCase(purchaseSubscriptions.rejected, (state, action) => {
            state.isLoading = false;
            state.error = action.payload?.message;
        }).addCase(purchaseSubscriptions.fulfilled, (state, action) => {
            state.isLoading = false;
            state.error = null;
            state.message = action.payload?.message;
        })
    },
});

export const purchaseSubscriptions = createAsyncThunk(
    '/subscription/buy',
    async (data, { rejectWithValue }) => {
        try {
            const response = await axios.post(`${BASE_URL}/subscription/subscribe`, data);
            return response.data;
        } catch (error) {
            if (axios.isAxiosError(error)) {
                return rejectWithValue(error.response?.data || error.message);
            }

            return rejectWithValue('An unknown error occurred');
        }
    }
);


export const fetchSubscriptionByid = createAsyncThunk('/subscription/get-by-id', async (id,{rejectWithValue}) => {
    try {
        const response = await axios.get(`${BASE_URL}/subscription/get-by-id/${id}`);
        return response.data
    } catch (error) {
        console.dir(error,{depth:null});
        return rejectWithValue(error.response? error.response.data : 'An error occurred');
    }
})


export const getUserSubscription = createAsyncThunk('/subscription/user-sub', async (_,{rejectWithValue}) => {
    try {
        const headerData = await headerConfig()
        const response = await axios.get(`${BASE_URL}/subscription/user-sub`,headerData);
        return response.data
    } catch (error) {
        console.dir(error,{depth:null});
        return rejectWithValue(error.response ? error.response.data : 'An error occurred');
    }
})


export const {clearError,clearMessage} = subscribeSlice.actions
export default subscribeSlice.reducer