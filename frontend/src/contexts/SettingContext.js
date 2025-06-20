import React, { createContext, useContext, useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchFullSettings } from '../store-slice/setting-slice';
const SettingContext = createContext(undefined);

export const SettingsProvider = ({ children }) => {
	const{Setting} = useSelector((state) => state.setting);
	const dispatch = useDispatch();

	useEffect(()=>{
		dispatch(fetchFullSettings());
	},[dispatch])
	return (
		<SettingContext.Provider value={{Setting}}>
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
