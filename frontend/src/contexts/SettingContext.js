import { createContext, useContext, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { clearError, clearMessage, fetchFullSettings, subscribeToNewsLetter } from '../store-slice/setting-slice';
import { useToast } from './ToastingContext';
const SettingContext = createContext(undefined);

export const SettingsProvider = ({ children }) => {
	const{Setting,isLoading,error,message} = useSelector((state) => state.setting);
	const {toast} = useToast();
	const dispatch = useDispatch();
	const subscribeToNewsletter = async (email) => {
		dispatch(subscribeToNewsLetter(email));
	}
	useEffect(()=>{
		dispatch(fetchFullSettings());
	},[])
	const authFlags = Setting?.authSettings || {};
	useEffect(()=>{
		if(error){
			toast('error', error);
			const timer = setTimeout(() => {
				dispatch(clearError());
			},3000)
			return () => clearTimeout(timer);
		}
	},[error])
	useEffect(()=>{
		if(message){
			toast('success', message);
			const timer = setTimeout(() => {
				dispatch(clearMessage());
			},3000)
			return () => clearTimeout(timer);
		}
	},[message])
	return (
		<SettingContext.Provider value={{
			Setting,
			isLoading,
			authFlags,
			subscribeToNewsletter,
		}}>
			{children}
		</SettingContext.Provider>
	);
};

export const useSettings = () => {
	const context = useContext(SettingContext);
	if (context === undefined) {
		throw new Error('Settings must be used within a SettingProvider');
	}
	return context;
};
