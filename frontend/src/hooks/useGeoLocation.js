import { useState, useEffect } from 'react';

export function useGeoLocation(options) {
	const [location, setLocation] = useState(null);
	const [error, setError] = useState(null);

	useEffect(() => {
		if (!navigator.geolocation) {
			setError('Geolocation is not supported by your browser');
			return;
		}

		const onSuccess = (position) => {
			setLocation({
				latitude: position.coords.latitude,
				longitude: position.coords.longitude,
				accuracy: position.coords.accuracy,
			});
		};

		const onError = (err) => {
			setError(err.message);
		};

		const watcher = navigator.geolocation.getCurrentPosition(onSuccess, onError, options);

		return () => {
			if (watcher && navigator.geolocation.clearWatch) {
				navigator.geolocation.clearWatch(watcher);
			}
		};
  	}, [options]);

  	return { location, error };
}