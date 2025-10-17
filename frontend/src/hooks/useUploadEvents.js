import { useEffect } from 'react';
import { UploadEvents } from '../utils/uploadEvents';

export const useUploadEvents = (handlers = {}) => {
	useEffect(() => {
		const entries = Object.entries(handlers).map(([type, fn]) => {
			const listener = (e) => fn?.(e.detail);
			window.addEventListener(type, listener);
			return () => window.removeEventListener(type, listener);
		});
		return () => entries.forEach((off) => off());
	}, [handlers]);
};