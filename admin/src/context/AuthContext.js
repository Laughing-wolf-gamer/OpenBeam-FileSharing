import React, { createContext, useContext, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { getUser, loginUser, logOutUser } from '../store-slice/auth-slice';
// Create the context
const AuthContext = createContext(undefined);

// Custom hook to access the context
export const useAuth = () => {
	const context = useContext(AuthContext);
	if (context === undefined) {
		throw new Error('useAuth must be used within an AuthProvider');
	}
	return context;
};

// AuthProvider component
export const AuthProvider = ({ children }) => {
	const{user,isAuthenticated,isLoading,error} = useSelector(state=> state.auth);
	const dispatch = useDispatch();
	const login = async (email, password) => {
		// Simulate login
		if (email && password) {
			dispatch(loginUser({ email, password }));
		}
	};

	const logout = () => {
		dispatch(logOutUser());
	};
	useEffect(()=>{
		dispatch(getUser());
	},[dispatch])

	return (
		<AuthContext.Provider value={{ user, isAuthenticated,isLoading, login, logout }}>
			{children}
		</AuthContext.Provider>
	);
};
