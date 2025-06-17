import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios"
import { BASE_URL, headerConfig, removeToken, saveToken } from "../../config";


const initialState = {
    isAuthenticated: false,
    isLoading:false,
    user: null,
    token: null,
    error: null,
    message: null
}

const authSlice = createSlice({
    name: 'auth',
    initialState,
    reducers: {
        clearError: (state, action) => {
            state.error = null;
        },
        clearMessage: (state, action) => {
            state.message = null;
        },
        logOutUser:(state,action)=>{
            state.isAuthenticated = false;
            state.user = null;
            state.token = null;
            removeToken()
        }
    },
    extraReducers: (builder) => {
        builder.addCase(registerUser.pending, (state, action) => {
            state.isLoading = true;
            state.isAuthenticated = false;
            state.user = null;
            state.token = null;
            state.error = null;
        })
        .addCase(registerUser.rejected, (state, action) => {
            console.log("Error Occurred: ",action.payload);
            state.error = action.payload?.message;
            state.isLoading = false;
        })
        .addCase(registerUser.fulfilled, (state,action) => {
            state.isLoading = false;
            state.error = null;
            state.isAuthenticated = true
            state.message = action.payload?.message;
            state.user = action.payload.user
            state.token = action.payload.token
            saveToken(action.payload.token);
        }).addCase(loginUser.pending, (state, action) => {
            state.isLoading = true;
            state.isAuthenticated = false;
            state.user = null;
            state.token = null;
            state.error = null;
        }).addCase(loginUser.rejected, (state, action) => {
            state.error = action.payload?.message;
            state.isLoading = false;
            console.log("Log In Error:  ",action.payload);
        }).addCase(loginUser.fulfilled, (state,action) => {
            state.isLoading = false;
            state.error = null;
            state.isAuthenticated = true
            state.message = action.payload?.message;
            state.user = action.payload.user
            state.token = action.payload.token
            saveToken(action.payload.token);
        }).addCase(getUser.pending, (state, action) => {
            state.isLoading = true;
            state.isAuthenticated = false;
            state.user = null;
            state.token = null;
            state.error = null;
        }).addCase(getUser.rejected, (state, action) => {
            console.log("Error Occurred: ",action.payload);
            state.error = action.payload?.message;
            state.isLoading = false;
        }).addCase(getUser.fulfilled, (state,action) => {
            state.isLoading = false;
            state.isAuthenticated = true
            state.error = null;
            state.message = action.payload?.message;
            state.user = action.payload.user
        }).addCase(updateUser.pending, (state, action) => {
            state.isLoading = true;
            state.isAuthenticated = false;
            state.user = null;
            state.error = null;
        }).addCase(updateUser.rejected, (state, action) => {
            console.log("Error Occurred: ",action.payload);
            state.error = action.payload?.message;
            state.isLoading = false;
        }).addCase(updateUser.fulfilled, (state,action) => {
            state.isLoading = false;
            state.error = null;
            state.isAuthenticated = true
            state.message = action.payload?.message;
            state.user = action.payload?.user
            saveToken(action.payload.token);
        }).addCase(updatePassword.pending, (state, action) => {
            state.isLoading = true;
            state.error = null;
        }).addCase(updatePassword.rejected, (state, action) => {
            state.isLoading = false;
            state.error = action.payload?.message;
        }).addCase(updatePassword.fulfilled, (state,action) => {
            state.isLoading = false;
            state.error = null;
            state.message = action.payload?.message;
        })
    },
});

export const registerUser = createAsyncThunk(
    '/authentication/register', // Action type
    async (data, { rejectWithValue }) => {
        try {
            
            const response = await axios.post(`${BASE_URL}/auth/register`, data);
            return response.data; // On success, return the response data (user details, token, etc.)
        } catch (error) {
            console.log("Error Occurred: ",error);
            // If an error occurs, reject the action with error response data
            return rejectWithValue(error.response ? error.response.data : 'An error occurred');
        }
    }
);
export const loginUser = createAsyncThunk(
    '/authentication/login',
    async (data, { rejectWithValue }) => {
        try {
            console.log('Log In Data:', `${BASE_URL}/auth/login`, data);
            const response = await axios.post(`${BASE_URL}/auth/login`, data);
            return response.data;
        } catch (error) {
            if (axios.isAxiosError(error)) {
                return rejectWithValue(error.response?.data || error.message);
            }

            return rejectWithValue('An unknown error occurred');
        }
    }
);
export const getUser = createAsyncThunk('/authentication/get-user', async (_,{rejectWithValue}) => {
    try {
        const headerData = await headerConfig()
        const response = await axios.get(`${BASE_URL}/auth/get-user`,headerData);
        return response.data
    } catch (error) {
        if (axios.isAxiosError(error)) {
            return rejectWithValue(error.response?.data || error.message);
        }
        return rejectWithValue(error.response ? error.response.data : 'An error occurred');
    }
})


export const updateUser = createAsyncThunk('/authentication/update-user', async (data,{rejectWithValue}) => {
    try {
        const headerData = await headerConfig()
        const response = await axios.put(`${BASE_URL}/auth/update-user`,data,headerData);
        return response.data
    } catch (error) {
        if (axios.isAxiosError(error)) {
            return rejectWithValue(error.response?.data || error.message);
        }
        return rejectWithValue(error.response ? error.response.data : 'An error occurred');
    }
})

export const updatePassword = createAsyncThunk('/authentication/update-password', async (data,{rejectWithValue}) => {
    try {
        const headerData = await headerConfig()
        const response = await axios.put(`${BASE_URL}/auth/update-password`,data,headerData);
        return response.data
    } catch (error) {
        console.log("Error Occurred: ",error);
        return rejectWithValue(error.response ? error.response.data : 'An error occurred');
    }
})


export const {clearError,clearMessage,logOutUser} = authSlice.actions
export default authSlice.reducer