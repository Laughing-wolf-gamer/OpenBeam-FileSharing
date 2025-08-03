import React, { createContext, useContext, useEffect } from 'react';
import { toast as createCheckToast } from "react-fox-toast";
import { inProduction } from '../config';
// Create the context
const ToastContext = createContext();

// Provider component
export const ToastProvider = ({ children }) => {
    
    const toast = (type, message) => {
		switch (type) {
			case "success":
				createCheckToast.success(message);
				break;
			case 'error':
				createCheckToast.error(message);
				break;
			case 'info':
				createCheckToast.info(message);
				break;
			case 'warning':
				createCheckToast.warning(message);
				break;
			default:
				createCheckToast.custom(message);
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
					toast("error",'Opening Developer Tools is not allowed!');
				}
			};
			
			window.addEventListener('keydown', handleKeyPress);
			
			return () => {
				window.removeEventListener('keydown', handleKeyPress);
			};
		}
	}, []);

	return (
		<ToastContext.Provider value={{ toast }}>
			{children}
		</ToastContext.Provider>
	);
};

// Custom hook to use the toast context
export const useToast = () => {
	return useContext(ToastContext);
};