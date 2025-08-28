import React, { createContext, useContext, useState, useLayoutEffect, useMemo } from 'react';

const ThemeContext = createContext(undefined);

export const ThemeProvider = ({ children }) => {
	const [isDarkMode, setIsDarkMode] = useState(() => {
		if (typeof window === 'undefined') return false;
		const savedTheme = window.localStorage.getItem('theme');
		const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
		return savedTheme === 'dark' || (!savedTheme && prefersDark);
	});

	useLayoutEffect(() => {
		const root = window.document.documentElement;
		if (isDarkMode) {
			root.classList.add('dark');
			window.localStorage.setItem('theme', 'dark');
		} else {
			root.classList.remove('dark');
			window.localStorage.setItem('theme', 'light');
		}
	}, [isDarkMode]);

	const toggleTheme = () => setIsDarkMode(prev => !prev);

	const value = useMemo(() => ({ isDarkMode, toggleTheme }), [isDarkMode]);

	return (
		<ThemeContext.Provider value={value}>
			{children}
		</ThemeContext.Provider>
	);
};

export const useTheme = () => {
	const context = useContext(ThemeContext);
	if (context === undefined) {
		throw new Error('useTheme must be used within a ThemeProvider');
	}
	return context;
};
