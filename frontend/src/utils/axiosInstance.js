// utils/axiosInstance.js
import axios from 'axios';
import { BASE_URL } from '../config';

const axiosInstance = axios.create({
	baseURL: BASE_URL,
	headers: { },
});

// Interceptor to add Authorization and cache-control headers
axiosInstance.interceptors.request.use((config) => {
	const parseRememberMe = localStorage.getItem('remember-me')
    let token = 'N/A'
	if(parseRememberMe === 'true'){
		token = localStorage.getItem("token");
	}else{
		token = sessionStorage.getItem('token')
	}
    /* const headers = {
        withCredentials:true,
        headers: {
            Authorization:`Bearer ${token}`,
            "Cache-Control": "no-cache, must-revalidate, proxy-revalidate"
        },
    }
    return headers; */
	if (token) {
		config.headers.Authorization = `Bearer ${token}`;
		config.headers['Cache-Control'] = 'no-cache, must-revalidate, proxy-revalidate';
	}

	return config;
}, (error) => {
	return Promise.reject(error);
});

export default axiosInstance;
