import React, { createContext, useContext, useState, useLayoutEffect, useMemo, useEffect, useCallback } from 'react';

const ThemeContext = createContext(undefined);
const ORDER = ['light', 'dark', 'system'];

const getSystemPrefersDark = () =>
	typeof window !== 'undefined' &&
	window.matchMedia &&
	window.matchMedia('(prefers-color-scheme: dark)').matches;

export const ThemeProvider = ({ children }) => {
	const getInitial = () => {
		if (typeof window === 'undefined') return { mode: 'system', isDark: false };
		const saved = window.localStorage.getItem('theme');
		const mode = saved === 'light' || saved === 'dark' || saved === 'system' ? saved : 'system';
		const isDark = mode === 'dark' || (mode === 'system' && getSystemPrefersDark());
		return { mode, isDark };
	};

	const [{ mode, isDark }, setThemeState] = useState(getInitial);

	useLayoutEffect(() => {
		const root = document.documentElement;
		if (isDark) root.classList.add('dark');
		else root.classList.remove('dark');
		root.dataset.theme = isDark ? 'dark' : 'light';
		window.localStorage.setItem('theme', mode);
	}, [mode, isDark]);

	useEffect(() => {
		const mql = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
		if (!mql) return;
		const onChange = (e) => {
			if (mode === 'system') setThemeState((s) => ({ ...s, isDark: e.matches }));
		};
		if (mql.addEventListener) mql.addEventListener('change', onChange);
		else mql.addListener(onChange);
		return () => {
			if (mql.removeEventListener) mql.removeEventListener('change', onChange);
			else mql.removeListener(onChange);
		};
	}, [mode]);

	const setThemeMode = useCallback((nextMode) => {
		const safe = ORDER.includes(nextMode) ? nextMode : 'system';
		const dark = safe === 'dark' || (safe === 'system' && getSystemPrefersDark());
		setThemeState({ mode: safe, isDark: dark });
	}, []);

	const toggleTheme = useCallback(() => {
		setThemeState((curr) => {
			const idx = ORDER.indexOf(curr.mode);
			const next = ORDER[(idx + 1) % ORDER.length];
			const dark = next === 'dark' || (next === 'system' && getSystemPrefersDark());
			return { mode: next, isDark: dark };
		});
	}, []);

	const value = useMemo(
		() => ({ isDarkMode: isDark, mode, setThemeMode, toggleTheme, modes: ORDER }),
		[isDark, mode, setThemeMode, toggleTheme]
	);

	return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = () => {
	const context = useContext(ThemeContext);
	if (context === undefined) {
		throw new Error('useTheme must be used within a ThemeProvider');
	}
	return context;
};
