import { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(undefined);

export const AuthProvider = ({ children }) => {
	const [user, setUser] = useState(null);
	const [isLoading, setIsLoading] = useState(true);

	// Mock authentication for demonstration purposes
	useEffect(() => {
		const savedUser = localStorage.getItem('beamdrop_user');
		if (savedUser) {
			setUser(JSON.parse(savedUser));
		}
		setIsLoading(false);
	}, []);

	const login = async (email, password) => {
		setIsLoading(true);
		try {
			// Mock login - in a real app, this would be an API call
			const mockUser = {
				id: 'user_' + Math.random().toString(36).substr(2, 9),
				email,
				displayName: email.split('@')[0],
			};
			
			setUser(mockUser);
			localStorage.setItem('beamdrop_user', JSON.stringify(mockUser));
		} catch (error) {
			console.error('Login error:', error);
			throw error;
		} finally {
			setIsLoading(false);
		}
	};

	const register = async (email, password, displayName) => {
		setIsLoading(true);
		try {
			// Mock registration - in a real app, this would be an API call
			const mockUser = {
				id: 'user_' + Math.random().toString(36).substr(2, 9),
				email,
				displayName,
			};
			
			setUser(mockUser);
			localStorage.setItem('beamdrop_user', JSON.stringify(mockUser));
		} catch (error) {
			console.error('Registration error:', error);
			throw error;
		} finally {
			setIsLoading(false);
		}
	};

	const logout = async () => {
		setIsLoading(true);
		try {
			// Mock logout
			setUser(null);
			localStorage.removeItem('beamdrop_user');
		} catch (error) {
			console.error('Logout error:', error);
			throw error;
		} finally {
			setIsLoading(false);
		}
	};

	return (
		<AuthContext.Provider value={{ user, isLoading, login, register, logout }}>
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
