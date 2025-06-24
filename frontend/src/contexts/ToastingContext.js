import React, { createContext, useContext, useEffect } from 'react';
import { toast } from "react-fox-toast";
import { inProduction } from '../config';
// Create the context
const ToastContext = createContext();

// Provider component
export const ToastProvider = ({ children }) => {
    
    const createCheckToast = (type, message) => {
		// toast.removeAll();
		switch (type) {
			case "success":
				toast.success(message);
				break;
			case 'error':
				toast.error(message);
				break;
			case 'info':
				toast.info(message);
				break;
			case 'warning':
				toast.warning(message);
				break;
			default:
				toast.custom(message);
				break;
		}
	}
	useEffect(() => {
		if(inProduction){
			document.addEventListener('contextmenu', (e) => e.preventDefault());
			return () => {
				document.removeEventListener('contextmenu', (e) => e.preventDefault());
			};
		}
	}, []);
	
	useEffect(() => {
		if(inProduction){
			const handleKeyPress = (event) => {
				if (event.key === 'F12' || (event.ctrlKey && event.shiftKey && event.key === 'I')) {
					event.preventDefault();
					createCheckToast("error",'Opening Developer Tools is not allowed!');
				}
			};
			
			window.addEventListener('keydown', handleKeyPress);
			
			return () => {
				window.removeEventListener('keydown', handleKeyPress);
			};
		}
	}, []);

	return (
		<ToastContext.Provider value={{ createCheckToast }}>
			{children}
		</ToastContext.Provider>
	);
};

// Custom hook to use the toast context
export const useToast = () => {
	return useContext(ToastContext);
};