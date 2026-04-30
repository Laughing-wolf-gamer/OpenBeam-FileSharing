import React, { useState, useCallback, useEffect, lazy, Suspense } from 'react';
import { createPortal } from 'react-dom';
import { Loader, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useLocation } from 'react-router-dom';
import { useUploading } from '../../contexts/UploadingContext';
import { isBrowser } from '../../utils/browser';
const  LoginAuth  = lazy(()=> import('../layouts/LoginAuth').then(m => ({ default: m.LoginAuth })));
const SignupAuth = lazy(()=> import('../layouts/SignupAuth').then(m => ({ default: m.SignupAuth })));

export const AuthOverlayContext = React.createContext({ open: () => {}, close: () => {} });

export const AuthOverlayProvider = ({ children }) => {
	const { user,error,message } = useAuth();
	const { uploading } = useUploading();
	const location = useLocation();
	const [mounted, setMounted] = useState(false);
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
		if (pathname.startsWith('/upload')) return !uploading;

		if (pathname === '/' || pathname === '/home') return !uploading;

		return true;
	}, [location.pathname, uploading]);

	useEffect(() => {
		if (!user && !openState.open && canPromptOnRoute()) {
			const idle = requestIdleCallback(() => {
			const minMs = 20000;
			const maxMs = 60000;
			const delay = Math.random() * (maxMs - minMs) + minMs;

			const timerId = setTimeout(() => {
				if (!user && !openState.open && canPromptOnRoute()) {
					open('login');
				}
			}, delay);

			return () => clearTimeout(timerId);
			});

			return () => cancelIdleCallback(idle);
		}
	}, [user, openState.open, canPromptOnRoute, open]);
	

	useEffect(() => {
		if (openState.open) {
			requestAnimationFrame(() => setMounted(true));
		} else {
			setMounted(false);
		}
	}, [openState.open]);

	useEffect(() => {
		if(!isBrowser) return;
		const onEsc = (e) => { if (e.key === 'Escape') close(); };
		if (openState.open) window.addEventListener('keydown', onEsc);
		return () => window.removeEventListener('keydown', onEsc);
	}, [openState.open, close]);
	const value = React.useMemo(() => ({ open, close }), [open, close]);
	return (
		<AuthOverlayContext.Provider value={value}>
			{children}
			{mounted && openState.open && !user && createPortal(
				<div className="fixed inset-0 z-[1000]">
					<div
						className="absolute inset-0 bg-black/40 backdrop-blur-md transition-opacity"
						onClick={close}
					/>

					<div className="absolute inset-0 flex items-center justify-center p-4">
						<div
							onClick={(e) => e.stopPropagation()}
							className="relative w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl border border-gray-200/60 dark:border-gray-700/60 bg-white/90 dark:bg-gray-900/90 backdrop-blur-xl shadow-2xl p-6 transition-opacity duration-200 opacity-100"
						>
							<h2 className="text-xl font-semibold text-center mb-4 dark:text-white">
								Welcome to OpenBeam
							</h2>
							{/* Close */}
							<button
								aria-label="Close"
								onClick={close}
								className="absolute top-3 right-3 p-2 rounded-full bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 transition"
							>
								<X className="w-4 h-4" />
							</button>

							<Suspense fallback={<Loader className="animate-spin" />}>
								<GoogleAuthWrapper>
									<Suspense fallback={null}>
										{openState.mode === "login" ? <LoginAuth /> : <SignupAuth />}
									</Suspense>
								</GoogleAuthWrapper>
							</Suspense>

						</div>
					</div>
				</div>,
				document.body
			)}
		</AuthOverlayContext.Provider>
	);
};
const GoogleAuthWrapper = lazy(() =>
	import('@react-oauth/google').then(m => ({
		default: ({ children }) => (
			<m.GoogleOAuthProvider clientId={process.env.REACT_APP_GOOGLE_CLIENT_ID}>
				{children}
			</m.GoogleOAuthProvider>
		)
	}))
);

export const useAuthOverlay = () => React.useContext(AuthOverlayContext);