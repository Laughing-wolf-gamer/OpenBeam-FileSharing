import AsyncStorage from '@react-native-async-storage/async-storage';
import { v4 as uuidv4 } from 'uuid';
// import { API_BASE_URL , NODE_ENV } from '@env';
import Constants from 'expo-constants';
export const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
};


export const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric',
        year: 'numeric'
    });
};
export const saveToken = async (token) => {
    try {
        await AsyncStorage.setItem("token", token);
        console.log("Token saved securely.");
    } catch (error) {
        console.error("Error saving token:", error);
    }
};
export const getToken = async () => {
    try {
        const token = await AsyncStorage.getItem("token");
        if (token !== null) {
            console.log("Token retrieved:", token);
            return token;
        }
    } catch (error) {
        console.error("Error retrieving token:", error);
    }
};
export const removeToken = async () => {
    try {
        await AsyncStorage.removeItem("token");
        console.log("Token removed.");
    } catch (error) {
        console.error("Error removing token:", error);
    }
};

export const headerConfig = async ()=>{
    const token = await getToken();
    console.log("Header Token: ",token);
    const headers = {
        withCredentials:true,
        headers: {
            Authorization:`Bearer ${token}`,
            "Cache-Control": "no-cache, must-revalidate, proxy-revalidate"
        },
    }
    return headers;
}
export const generateRoomRandId = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    return Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
};

// 3. Long Random ID: Base36 + crypto randomness fallback
export const generateId = () => {
    const array = new Uint32Array(4);
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
        crypto.getRandomValues(array);
        return Array.from(array, val => val.toString(36)).join('');
    }

    // Fallback for older JS engines
    return (
        Math.random().toString(36).substring(2) +
        Math.random().toString(36).substring(2)
    );
};


export const fileExpires = [
	{
		label: "1 min",
		value: '1m',
	},
	{
		label:"2 min",
		value: '2m',
	},
	{
		label: "10 min",
		value: '10m',
	},
	{
		label: "30 min",
		value: '30m',
	},
	{
		label: "1 Hour",
		value: '60m',
	},
	{
		label: "1 Day",
		value: '1',
	},
	{
		label: "3 Days",
		value: '3',
	},
	{
		label: "7 Days",
		value: '7',
	},
	{
		label: "14 Days",
		value: '14',
	},
	{
		label: "30 Days",
		value: '30',
	},
	{
		label: "90 Days",
		value: '90',
	},
]
export const getExpiresTime = (expiration) => {
	const addTime = (date, amount, unit) => {
		const newDate = new Date(date);
		switch (unit) {
			case 's':
				newDate.setSeconds(newDate.getSeconds() + amount);
				break;
			case 'm':
				newDate.setMinutes(newDate.getMinutes() + amount);
				break;
			case 'h':
				newDate.setHours(newDate.getHours() + amount);
				break;
			case 'd':
				newDate.setDate(newDate.getDate() + amount);
				break;
			default:
				throw new Error(`Unsupported time unit: ${unit}`);
		}
		return newDate;
	};

	const now = new Date();

	// Match pattern like "10s", "5m", "3d", etc.
	const match = /^(\d+)([smhd])$/.exec(expiration);
	if (match) {
		const value = parseInt(match[1], 10);
		const unit = match[2];
		return addTime(now, value, unit);
	}

	throw new Error(`Invalid expiration format: ${expiration}`);
};


export const CHUNK_SIZE = 5 * 1024 * 1024; // 5MB chunk size
export const MAX_RETRIES = 3;

// themes.js
export const lightTheme = {
    background: '#FFFFFF',
    text: '#000000',
    card: '#F3F4F6',
};

export const darkTheme = {
    background: '#1F2937',
    text: '#FFFFFF',
    card: '#374151',
};

// app.js
const {
    apiBaseUrl,
    NODE_ENV
} = Constants.manifest.extra;
export const BASE_URL = `${apiBaseUrl}/api`
export const SOCKET_URL = apiBaseUrl
export const inProduction = NODE_ENV;