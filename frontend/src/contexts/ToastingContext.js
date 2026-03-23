import {
	createContext,
	useContext,
	useEffect,
	useCallback,
	useMemo
} from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { popToast } from '../store-slice/toast-slice';
import { toast as createCheckToast } from "react-fox-toast";
import { inProduction } from '../config';
import { isBrowser } from '../utils/browser';

const ToastContext = createContext(null);

export const ToastProvider = ({ children }) => {
	const dispatch = useDispatch();

	const queue = useSelector(
		(s) => s.toasts?.queue,
		(a, b) => a?.length === b?.length
	) || [];

	const toast = useCallback((type, message) => {
		switch (type) {
			case "success":
				createCheckToast.success(message);
				break;
			case "error":
				createCheckToast.error(message);
				break;
			case "info":
				createCheckToast.info(message);
				break;
			case "warning":
				createCheckToast.warning(message);
				break;
			default:
				createCheckToast.custom(message);
				break;
		}
	}, []);

	useEffect(() => {
		if (!queue.length) return;

		const { type, message, duration } = queue[0];

		toast(type, message);

		const t = setTimeout(() => {
			dispatch(popToast());
		}, duration ?? 3500);

		return () => clearTimeout(t);
	}, [queue[0], toast, dispatch]);

	useEffect(() => {
		if (!inProduction || !isBrowser) return;

		const handler = (e) => e.preventDefault();
		document.addEventListener('contextmenu', handler);

		return () => document.removeEventListener('contextmenu', handler);
	}, []);

	useEffect(() => {
		if (!inProduction || !isBrowser) return;

		const handleKeyPress = (event) => {
			if (
				event.key === 'F12' ||
				(event.ctrlKey && event.shiftKey && event.key === 'I')
			) {
				event.preventDefault();
				toast("warning", 'Opening Developer Tools is not allowed!');
			}
		};

		window.addEventListener('keydown', handleKeyPress);
		return () => window.removeEventListener('keydown', handleKeyPress);
	}, [toast]);

	const value = useMemo(() => ({ toast }), [toast]);

	return (
		<ToastContext.Provider value={value}>
			{children}
		</ToastContext.Provider>
	);
};

export const useToast = () => {
	const context = useContext(ToastContext);
	if (!context) {
		throw new Error('useToast must be used within a ToastProvider');
	}
	return context;
};