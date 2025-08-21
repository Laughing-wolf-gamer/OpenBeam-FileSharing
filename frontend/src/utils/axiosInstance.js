import axios from 'axios';
import { BASE_URL } from '../config';
import logger from './logger.utils';

const axiosInstance = axios.create({
	baseURL: BASE_URL,
	headers: {},
});

// Interceptor to add Authorization and cache-control headers
axiosInstance.interceptors.request.use((config) => {
	// Ensure anonymous id exists (for cookie consent / analytics) without using IP/UA
	try {
		let anonId = localStorage.getItem('anonId');
		if(!anonId){
			anonId = (crypto?.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2)+Date.now().toString(36));
			localStorage.setItem('anonId', anonId);
		}
		config.headers['x-anon-id'] = anonId;
	} catch(e) {
		logger.error("Error setting x-anon-id header:", e.message);
	}
	const parseRememberMe = localStorage.getItem('remember-me')
    let token = 'N/A'
	if(parseRememberMe === 'true'){
		token = localStorage.getItem("token");
	}else{
		token = sessionStorage.getItem('token')
	}
	logger.info("Using token:", token);
	if (token) {
		config.headers.Authorization = `Bearer ${token}`;
		config.headers['Cache-Control'] = 'no-cache, must-revalidate, proxy-revalidate';
	}

	return config;
}, (error) => {
	return Promise.reject(error);
});

export default axiosInstance;
