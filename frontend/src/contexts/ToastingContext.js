import { createContext, useContext, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { popToast } from '../store-slice/toast-slice';
import { toast as createCheckToast } from "react-fox-toast";
import { inProduction } from '../config';
import { isBrowser } from '../utils/browser';

// Create the context
const ToastContext = createContext();

export const ToastProvider = ({ children }) => {
	const dispatch = useDispatch();
	const queue = useSelector((s) => s.toasts?.queue || []);

	const toast = (type, message) => {
		switch (type) {
			case "success": createCheckToast.success(message); break;
			case "error":   createCheckToast.error(message);   break;
			case "info":    createCheckToast.info(message);    break;
			case "warning": createCheckToast.warning(message); break;
			default:        createCheckToast.custom(message);  break;
		}
	};

	// Auto-consume queued toasts from Redux
	useEffect(() => {
		if (!queue.length) return;
		const { type, message, duration } = queue[0];
		toast(type, message);
		const t = setTimeout(() => dispatch(popToast()), duration ?? 3500);
		return () => clearTimeout(t);
	}, [queue, dispatch]);

	useEffect(() => {
		if(inProduction){
			const handler = (e) => e.preventDefault();
			document.addEventListener('contextmenu', handler);
			return () => document.removeEventListener('contextmenu', handler);
		}
	}, []);
	useEffect(() => {
		if(!isBrowser) return;
		if(inProduction){
			const handleKeyPress = (event) => {
				if (event.key === 'F12' || (event.ctrlKey && event.shiftKey && event.key === 'I')) {
				event.preventDefault();
					toast("warning",'Opening Developer Tools is not allowed!');
				}
			};
			window.addEventListener('keydown', handleKeyPress);
			return () => window.removeEventListener('keydown', handleKeyPress);
		}
	}, []);

	return <ToastContext.Provider value={{ toast }}>{children}</ToastContext.Provider>;
};

// Custom hook to use the toast context
export const useToast = () => useContext(ToastContext);