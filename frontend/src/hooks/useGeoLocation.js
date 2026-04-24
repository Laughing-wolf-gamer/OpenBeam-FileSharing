import { useState, useEffect } from 'react';

export function useGeoLocation(options) {
	const [location, setLocation] = useState(null);
	const [error, setError] = useState(null);

	useEffect(() => {
		if (!navigator.geolocation) {
			setError('Geolocation is not supported by your browser');
			return;
		}

		let isMounted = true;

		const onSuccess = (position) => {
			if (!isMounted) return;

			setLocation({
				latitude: position.coords.latitude,
				longitude: position.coords.longitude,
				accuracy: position.coords.accuracy,
			});
		};

		const onError = (err) => {
			if (!isMounted) return;
			setError(err.message);
		};

		navigator.geolocation.getCurrentPosition(
			onSuccess,
			onError,
			options
		);

		return () => {
			isMounted = false;
		};

	}, [options]);

	return { location, error };
}