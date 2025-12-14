import axios from 'axios';
import logger from './logger.utils';

const axiosInstance = axios.create({
	baseURL: `${process.env.REACT_APP_BASE_API}/api`,
	headers: {},
	withCredentials: true,
});

axiosInstance.interceptors.request.use(
	(config) => {
		// anonymous id header
		try {
			let anonId = localStorage.getItem('anonId');
			if (!anonId) {
				anonId =
				(crypto?.randomUUID
					? crypto.randomUUID()
					: Math.random().toString(36).slice(2) + Date.now().toString(36));
				localStorage.setItem('anonId', anonId);
			}
			config.headers['x-anon-id'] = anonId;
		} catch (e) {
			logger.error('Error setting x-anon-id header:', e.message);
		}

		const remember = localStorage.getItem('remember-me') === 'true';
		const token = remember ? localStorage.getItem('token') : sessionStorage.getItem('token');
		if (token) {
			config.headers.Authorization = `Bearer ${token}`;
			config.headers['Cache-Control'] = 'no-cache, must-revalidate, proxy-revalidate';
		}
		return config;
	},
	(error) => Promise.reject(error)
);

let refreshing = false;
let queue = [];

axiosInstance.interceptors.response.use(
	(res) => res,
	async (error) => {
		const { response, config } = error || {};
		if (response?.status === 401 && !config._retry) {
		config._retry = true;

		if (refreshing) {
			await new Promise((resolve) => queue.push(resolve));
		} else {
			refreshing = true;
			try {
				// Lazy import store to avoid circular dependency
				const { default: store } = await import('../store');
				const { refreshAccessToken, logOutUser } = await import('../store-slice/auth-slice');

				const result = await store.dispatch(refreshAccessToken()).unwrap();
				const newToken = result?.token;
				const remember = localStorage.getItem('remember-me') === 'true';
				if (newToken) {
					if (remember) localStorage.setItem('token', newToken);
					else sessionStorage.setItem('token', newToken);
				} else {
					store.dispatch(logOutUser());
				}
				} catch (e) {
				try {
					const { default: store } = await import('../store');
					const { logOutUser } = await import('../store-slice/auth-slice');
					store.dispatch(logOutUser());
				} catch {}
			} finally {
				queue.forEach((r) => r());
				queue = [];
				refreshing = false;
			}
		}

		const remember = localStorage.getItem('remember-me') === 'true';
		const token = remember ? localStorage.getItem('token') : sessionStorage.getItem('token');
		if (token) config.headers.Authorization = `Bearer ${token}`;
			return axiosInstance(config);
		}
		return Promise.reject(error);
	}
);

export default axiosInstance;
