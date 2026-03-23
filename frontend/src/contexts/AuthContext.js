import { createContext, useContext, useEffect, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
    clearError, clearMessage, getUser, logInWithTokenGithub,
    loginUser, logOutUser, registerUser, updatePassword, updateUser,
	generateDropZoneId,
	updateUserSettings,
	logInWithGoogle,
	logOutbackend
} from '../store-slice/auth-slice';
import { useToast } from './ToastingContext';
import { BASE_URL } from '../config';
import logger from '../utils/logger.utils';
import { isBrowser } from '../utils/browser';

const AuthContext = createContext(undefined);

export const AuthProvider = ({ children }) => {
    const { user, isLoading, error, message } = useSelector(state => state.auth);
    const { toast } = useToast();
    const dispatch = useDispatch();

    const register = useCallback((data) => {
        dispatch(registerUser(data));
    }, [dispatch]);

    const login = useCallback((data) => {
        dispatch(loginUser(data));
    }, [dispatch]);

    const authUsingGithub = useCallback(() => {
		if(isBrowser){
        	window.location.href = `${BASE_URL}/auth/github`;
		}
    }, []);

    const loginWithToken = useCallback(async (token) => {
		try {
			const parseRememberMe = localStorage.getItem('remember-me')
			if(parseRememberMe  === 'true'){
				localStorage.setItem('token', token);
			}else{
				sessionStorage.setItem('token', token);
			}
        	await dispatch(logInWithTokenGithub()).unwrap();
			toast('success', 'Logged in successfully!');
		} catch (error) {
			logger.error('GitHub login failed:', error);
		}
    }, [dispatch]);

    const logout = useCallback(() => {
        dispatch(logOutUser());
		dispatch(logOutbackend())
    }, [dispatch]);
	const UpdateUserSetting = useCallback((data) => {
		dispatch(updateUserSettings(data));
	}, [dispatch]);
    const UpdatePassword = useCallback((data) => {
        dispatch(updatePassword(data));
    }, [dispatch]);
	const GenerateDropZoneId = useCallback(() => {
		dispatch(generateDropZoneId());
	}, [dispatch]);

    const UpdateUser = useCallback((data) => {
        dispatch(updateUser(data));
    }, [dispatch]);
	const loginWithGoogleToken = useCallback(async(token) => {
		dispatch(logInWithGoogle(token));
	}, [dispatch]);

    useEffect(() => {
        dispatch(getUser());
    }, []);

    useEffect(() => {
        if (error) {
            toast('error', error);
            const timer = setTimeout(() => {
                dispatch(clearError());
            }, 2000);
            return () => clearTimeout(timer);
        }
    }, [error, dispatch]);

    useEffect(() => {
        if (message) {
            toast('success', message);
            const timer = setTimeout(() => {
                dispatch(clearMessage());
            }, 2000);
            return () => clearTimeout(timer);
        }
    }, [message, dispatch]);

    return (
        <AuthContext.Provider value={{
            user, 
			isLoading,
			error, 
			message,
			loginWithToken, 
            login, 
			register, 
			authUsingGithub, 
			logout, 
			UpdatePassword, 
			UpdateUser, 
			GenerateDropZoneId,
			UpdateUserSetting,
			loginWithGoogleToken,
        }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};
