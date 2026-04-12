import React, { useState, useCallback, useEffect, lazy } from 'react';
import { createPortal } from 'react-dom';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useLocation } from 'react-router-dom';
import { useUploading } from '../../contexts/UploadingContext';
import { isBrowser } from '../../utils/browser';
const  LoginAuth  = lazy(()=> import('../layouts/LoginAuth').then(m => ({ default: m.LoginAuth })));
const SignupAuth = lazy(()=> import('../layouts/SignupAuth').then(m => ({ default: m.SignupAuth })));

export const AuthOverlayContext = React.createContext({ open: () => {}, close: () => {} });

export const AuthOverlayProvider = ({ children }) => {
	const { user } = useAuth();
	const { uploading } = useUploading();
	const location = useLocation();

	const [openState, setOpenState] = useState({ open: false, mode: 'login' });

	const open = useCallback((mode = 'login') => {
		if (user) return;
		setOpenState({ open: true, mode });
	}, [user]);

	const close = useCallback(() => setOpenState({ open: false, mode: 'login' }), []);

	useEffect(() => {
		if (user && openState.open) close();
	}, [user, openState.open, close]);

	const canPromptOnRoute = useCallback(() => {
		const pathname = location.pathname.toLowerCase();

		// if (pathname.startsWith('/d/') || pathname.startsWith('/share/')) return false;

		if (pathname.startsWith('/upload')) return !uploading;

		if (pathname === '/' || pathname === '/home') return !uploading;

		return true;
	}, [location.pathname, uploading]);

	useEffect(() => {
		let timerId;
		if (!user && !openState.open && canPromptOnRoute()) {
			const minMs = 20_000;
			const maxMs = 60_000;
			const delay = Math.floor(Math.random() * (maxMs - minMs + 1)) + minMs;
			timerId = setTimeout(() => {
				if (!user && !openState.open && canPromptOnRoute()) open('login');
			}, delay);
		}
		return () => { if (timerId) clearTimeout(timerId); };
	}, [user, openState.open, canPromptOnRoute, open]);

	useEffect(() => {
		if(!isBrowser) return;
		const onEsc = (e) => { if (e.key === 'Escape') close(); };
		if (openState.open) window.addEventListener('keydown', onEsc);
		return () => window.removeEventListener('keydown', onEsc);
	}, [openState.open, close]);

	return (
		<AuthOverlayContext.Provider value={{ open, close }}>
			{children}
			{openState.open && !user && createPortal(
				<div className="fixed inset-0 z-[1000]">
					<div className="absolute inset-0 bg-black/50" onClick={close} />
					<div className="absolute inset-0 flex items-center justify-center p-4">
						<div className="relative w-full max-w-md max-h-screen bg-white dark:bg-gray-800 rounded shadow-lg overflow-y-auto p-2">
							<button
								aria-label="Close"
								onClick={close}
								className="absolute -top-0 right-0 p-2 text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white"
							>
								<X className='w-5 h-5 hover:text-blue-300'/>
							</button>
							<GoogleOAuthProvider clientId={process.env.REACT_APP_GOOGLE_CLIENT_ID}>
								{openState.mode === 'login' ? <LoginAuth /> : <SignupAuth />}
							</GoogleOAuthProvider>
						</div>
					</div>
				</div>,
				document.body
			)}
		</AuthOverlayContext.Provider>
	);
};

export const useAuthOverlay = () => React.useContext(AuthOverlayContext);