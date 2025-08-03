// utils/axiosInstance.js
import axios from 'axios';
import { BASE_URL } from '../config';

const axiosInstance = axios.create({
	baseURL: BASE_URL,
	headers: {
		'Content-Type': 'application/json',
	},
});

// Interceptor to add Authorization and cache-control headers
axiosInstance.interceptors.request.use((config) => {
	const token = localStorage.getItem("token");

	if (token) {
		config.headers.Authorization = `Bearer ${token}`;
		config.headers['Cache-Control'] = 'no-cache, must-revalidate, proxy-revalidate';
	}

	return config;
}, (error) => {
	return Promise.reject(error);
});

export default axiosInstance;
