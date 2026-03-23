import React, { useState, useCallback, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { LoginPage, SignUpPage } from '../../pages/AuthPage';
import { X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useLocation } from 'react-router-dom';
import { useUploading } from '../../contexts/UploadingContext';
import { isBrowser } from '../../utils/browser';

export const AuthOverlayContext = React.createContext({ open: () => {}, close: () => {} });

export const AuthOverlayProvider = ({ children }) => {
	const { user } = useAuth();
	const { uploading } = useUploading(); // true when any upload in progress
	const location = useLocation();

	const [openState, setOpenState] = useState({ open: false, mode: 'login' });

	const open = useCallback((mode = 'login') => {
		if (user) return;
		setOpenState({ open: true, mode });
	}, [user]);

	const close = useCallback(() => setOpenState({ open: false, mode: 'login' }), []);

	// Auto-close when user logs in
	useEffect(() => {
		if (user && openState.open) close();
	}, [user, openState.open, close]);

	// Helper: should we allow auto prompt on this route?
	const canPromptOnRoute = useCallback(() => {
		const pathname = location.pathname.toLowerCase();

		// Block on download/share pages
		if (pathname.startsWith('/d/') || pathname.startsWith('/share/')) return false;

		// On upload page, only if no upload in progress
		if (pathname.startsWith('/upload')) return !uploading;

		// On home page, only if no upload in progress
		if (pathname === '/' || pathname === '/home') return !uploading;

		// Allow elsewhere
		return true;
	}, [location.pathname, uploading]);

	// Random timer to prompt auth if not logged in and allowed by route
	useEffect(() => {
		let timerId;
		if (!user && !openState.open && canPromptOnRoute()) {
			const minMs = 20_000; // 20s
			const maxMs = 60_000; // 60s
			const delay = Math.floor(Math.random() * (maxMs - minMs + 1)) + minMs;
			timerId = setTimeout(() => {
				if (!user && !openState.open && canPromptOnRoute()) open('login');
			}, delay);
		}
		return () => { if (timerId) clearTimeout(timerId); };
	}, [user, openState.open, canPromptOnRoute, open]);

	// Esc to close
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
								<X className='w-4 h-4'/>
							</button>
							<GoogleOAuthProvider clientId={process.env.REACT_APP_GOOGLE_CLIENT_ID}>
								{openState.mode === 'login' ? <LoginPage /> : <SignUpPage />}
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