import { createContext, useContext, useEffect, useCallback, useMemo } from 'react';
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
import logger from '../utils/logger.utils';
import { isBrowser } from '../utils/browser';
import { useToast } from '../hooks/use-toast';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
	const dispatch = useDispatch();
	const { toast } = useToast();

	const { user, isLoading, error, message } = useSelector(
		state => state.auth
	);

	const register = useCallback((data) => {
		dispatch(registerUser(data));
	}, [dispatch]);

	const login = useCallback((data) => {
		dispatch(loginUser(data));
	}, [dispatch]);

	const logout = useCallback(() => {
		dispatch(logOutUser());
		dispatch(logOutbackend());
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

	const generateDropZone = useCallback(() => {
		dispatch(generateDropZoneId());
	}, [dispatch]);

	const authUsingGithub = useCallback(() => {
		if (isBrowser) {
			window.location.href = `${BASE_URL}/auth/github`;
		}
	}, []);

	const loginWithGoogleToken = useCallback((token) => {
		dispatch(logInWithGoogle(token));
	}, [dispatch]);

	const loginWithToken = useCallback(async (token) => {
		try {
			const remember = localStorage.getItem('remember-me') === 'true';

			if (remember) {
				localStorage.setItem('token', token);
			} else {
				sessionStorage.setItem('token', token);
			}

			await dispatch(logInWithTokenGithub()).unwrap();

			toast({
				title: 'Success',
				description: 'Logged in successfully!',
				variant: 'success',
			});
		} catch (error) {
			logger.error('GitHub login failed:', error);
			toast({
				title: 'Error',
				description: 'GitHub login failed. Please try again.',
				variant: 'distructive',
			})
		}
	}, [dispatch, toast]);

	useEffect(() => {
		dispatch(getUser());
	}, [dispatch]);

	useEffect(() => {
		if (!error && !message) return;

		const type = error ? 'error' : 'success';
		const text = error || message;

		toast({
			title: type === 'error' ? 'Error' : 'Success',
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
		isLoading,
		error,
		message,
		login,
		register,
		authUsingGithub,
		logout,
		loginWithToken,
		UpdatePassword: updatePasswordData,
		UpdateUser: updateUserData,
		GenerateDropZoneId: generateDropZone,
		updateUserSettings: updateSettings,
		loginWithGoogleToken,
	}), [
		user,
		isLoading,
		error,
		message,
		login,
		register,
		authUsingGithub,
		logout,
		loginWithToken,
		updatePasswordData,
		updateUserData,
		generateDropZone,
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