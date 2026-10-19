import { createContext, useContext, useEffect, useCallback, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
	clearError,
	clearMessage,
	getUser,
	logInWithTokenGithub,
	loginUser,
	logOutUser,
	registerUser,
	updatePassword,
	updateUser,
	generateDropZoneId,
	updateUserSettings,
	logInWithGoogle,
	logOutbackend
} from '../store-slice/auth-slice';
import { BASE_URL } from '../config';
import { isBrowser } from '../utils/browser';
import { useToast } from '../hooks/use-toast';
import logger from '../utils/logger.utils';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
	const dispatch = useDispatch();
	const { toast } = useToast();
	const[isAuthenticatingGithub, setIsAuthenticatingGithub] = useState(false);
	const { user, isLoading, error, message } = useSelector(
		state => state.auth
	);

	const register = useCallback((data) => {
		return dispatch(registerUser(data));
	}, [dispatch]);

	const login = useCallback((data) => {
		dispatch(loginUser(data));
	}, [dispatch]);

	const logout = useCallback(() => {
		dispatch(logOutbackend());
		dispatch(logOutUser());
	}, [dispatch]);

	const updateUserData = useCallback((data) => {
		dispatch(updateUser(data));
	}, [dispatch]);

	const updatePasswordData = useCallback((data) => {
		dispatch(updatePassword(data));
	}, [dispatch]);

	const updateSettings = useCallback((data) => {
		dispatch(updateUserSettings(data));
	}, [dispatch]);
	const authUsingGithub = useCallback(() => {
		if (isBrowser) {
			window.location.href = `${BASE_URL}/auth/github`;
		}
		setIsAuthenticatingGithub(true);
	}, [isBrowser]);

	const loginWithGoogleToken = useCallback((token, referrerId) => {
		const request = dispatch(logInWithGoogle({ token, referrerId }));
		if (referrerId) {
			request.unwrap().then(() => sessionStorage.removeItem('ob:referral')).catch(() => {});
		}
		return request;
	}, [dispatch]);

	const loginWithToken = useCallback(async (token) => {
		try {
			localStorage.setItem('token', token);
			await dispatch(logInWithTokenGithub()).unwrap();
			toast({
				title: 'Success',
				description: 'Logged in successfully!',
				variant: 'success',
			});
		} catch (error) {
			toast({
				title: 'Error',
				description: 'GitHub login failed. Please try again.',
				variant: 'destructive',
			})
		}finally{
			setIsAuthenticatingGithub(false);
		}
	}, [dispatch, toast]);

	useEffect(() => {
		dispatch(getUser());
	}, [dispatch]);

	useEffect(() => {
		if (!error && !message) return;

		const type = error ? 'destructive' : 'success';
		const text = error || message;

		toast({
			title: type === 'destructive' ? 'Error' : 'Success',
			description: text,
			variant: type,
		});

		const timer = setTimeout(() => {
			if (error) dispatch(clearError());
			if (message) dispatch(clearMessage());
		}, 2000);

		return () => clearTimeout(timer);
	}, [error, message, dispatch, toast]);

	const value = useMemo(() => ({
		user,
		isLoading:isLoading || isAuthenticatingGithub,
		error,
		message,
		login,
		register,
		authUsingGithub,
		logout,
		loginWithToken,
		UpdatePassword: updatePasswordData,
		UpdateUser: updateUserData,
		updateUserSettings: updateSettings,
		loginWithGoogleToken,
	}), [
		user,
		isLoading,
		isAuthenticatingGithub,
		error,
		message,
		login,
		register,
		authUsingGithub,
		logout,
		loginWithToken,
		updatePasswordData,
		updateUserData,
		updateSettings,
		loginWithGoogleToken
	]);
	return (
		<AuthContext.Provider value={value}>
			{children}
		</AuthContext.Provider>
	);
};

export const useAuth = () => {
	const context = useContext(AuthContext);
	if (!context) {
		throw new Error('useAuth must be used within an AuthProvider');
	}
	return context;
};