import AsyncStorage from '@react-native-async-storage/async-storage';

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
export const generateRoomRandId = () => Math.random().toString(36).substring(2, 8).toUpperCase();
export const generateRandomRoomId = () => crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`;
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
	const expiresAt = new Date();
	switch(expiration){
		case "1m":
			expiresAt.setMinutes(expiresAt.getMinutes() + 1);
			break;
		case "2m":
			expiresAt.setMinutes(expiresAt.getMinutes() + 2);
			break;
		case "10m":
			expiresAt.setMinutes(expiresAt.getMinutes() + 10);
			break;
		case "30m":
			expiresAt.setMinutes(expiresAt.getMinutes() + 30);
			break;
		case '60m':
			expiresAt.setMinutes(expiresAt.getMinutes() + 60);
			break;
		default:
			expiresAt.setDate(expiresAt.getDate() + parseInt(expiration));
			break
	}
	return expiresAt;
}
export const generateId = () => {
  return Math.random().toString(36).substring(2, 15) + 
         Math.random().toString(36).substring(2, 15);
};
export const CHUNK_SIZE = 5 * 1024 * 1024; // 5MB chunk size
export const MAX_RETRIES = 3;
export const BASE_URL = 'http://192.168.0.110:5000/api'
export const SOCKET_URL = 'http://192.168.0.110:5000'
export const inProduction = false;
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
