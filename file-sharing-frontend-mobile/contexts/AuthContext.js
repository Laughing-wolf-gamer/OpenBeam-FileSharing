import { createContext, useContext, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { getUser, loginUser, logOutUser, registerUser, updatePassword, updateUser } from '../store-slice/auth-slice';
import { useToast } from './ToastContext';

const AuthContext = createContext(undefined);

export const AuthProvider = ({ children }) => {
	const{ user, isLoading,error,message } = useSelector(state=> state.auth);
    const{toast} = useToast()
	const dispatch = useDispatch();
	const register = (data)=>{
		dispatch(registerUser(data));
	}
	const login = (data)=>{
		dispatch(loginUser(data));
	}
	const logout = ()=>{
		dispatch(logOutUser());
	}
	const UpdatePassword = (data)=>{
		dispatch(updatePassword(data));
	}
	const UpdateUser = (data)=>{
		dispatch(updateUser(data));
	}
	useEffect(()=>{
		dispatch(getUser());
	},[dispatch])
    useEffect(()=>{
        if(user){
            toast('success', 'Logged in successfully!',"Successfully logged in! Welcome, "+user.name+"! :)")
        }
    },[user])
	return (
		<AuthContext.Provider value={{ user, isLoading, error, message, login, register, logout,UpdatePassword,UpdateUser }}>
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
