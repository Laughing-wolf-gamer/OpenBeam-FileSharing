import React, { createContext, useContext, useEffect } from 'react';
import { inProduction } from '../config';
import Toast from 'react-native-toast-message';
// Create the context
const ToastContext = createContext();

// Provider component
export const ToastProvider = ({ children }) => {
    
    const toast = (type, title,message) => {
        Toast.show({
            type: type,
            text1: title,
            text2: message,
            duration: 3000,
            position: 'top',
        });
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