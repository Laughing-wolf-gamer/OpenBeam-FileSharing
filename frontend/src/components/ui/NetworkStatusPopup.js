import { useState, useEffect, useRef } from 'react';
import { isBrowser } from '../../utils/browser';

const NetworkStatusPopup = () => {
	const [networkStatus, setNetworkStatus] = useState('connected'); // connected | low | offline
	const lastCheck = useRef(Date.now());

	useEffect(() => {
		if(!isBrowser) return;
		function updateStatus() {
		if (!navigator.onLine) {
			setNetworkStatus('offline');
			return;
		}
		fetch('https://httpbin.org/get', { method: 'GET', cache: 'no-store' })
			.then(() => setNetworkStatus('connected'))
			.catch(() => setNetworkStatus('low'));
		}
		window.addEventListener('online', updateStatus);
		window.addEventListener('offline', updateStatus);
		const interval = setInterval(() => {
			if (Date.now() - lastCheck.current > 5000) {
				updateStatus();
				lastCheck.current = Date.now();
			}
		}, 5000);
		updateStatus();
		return () => {
			window.removeEventListener('online', updateStatus);
			window.removeEventListener('offline', updateStatus);
			clearInterval(interval);
		};
	}, []);

	if (networkStatus === 'connected') return null;
	return (
		<div className={`fixed bottom-0 left-0 w-full z-50 flex justify-center`}>
			<div className={`mb-4 px-4 py-2 rounded shadow-lg text-white font-semibold text-sm ${networkStatus === 'offline' ? 'bg-red-600' : 'bg-yellow-500'}`}>
				{networkStatus === 'offline' ? 'No Internet Connection' : 'Network Connection is Unstable'}
			</div>
		</div>
	);
};

export default NetworkStatusPopup;
