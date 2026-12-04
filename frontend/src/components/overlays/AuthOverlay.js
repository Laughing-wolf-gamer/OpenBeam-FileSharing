import React, { useState, useCallback, useEffect, useId, lazy, Suspense } from 'react';
import { createPortal } from 'react-dom';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { Loader, X } from 'lucide-react';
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

	const [openState, setOpenState] = useState({ open: false, mode: 'login', reason: '' });
	const titleId = useId();
	const reasonId = useId();

	const open = useCallback((mode = 'login', reason = '') => {
		if (user) return;
		setOpenState({ open: true, mode, reason });
	}, [user]);

	const switchMode = useCallback((mode) => setOpenState((current) => ({ ...current, mode })), []);
	const close = useCallback(() => setOpenState({ open: false, mode: 'login', reason: '' }), []);

	useEffect(() => {
		if (user && openState.open) close();
	}, [user, openState.open, close]);

	const canPromptOnRoute = useCallback(() => {
		const pathname = location.pathname.toLowerCase();
		if (pathname.startsWith('/upload')) return !uploading;

		if (pathname.startsWith('/download')) return !uploading;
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

	useEffect(() => {
		if (!isBrowser) return;
		const onOpenLogin = (event) => {
			if (!user) open('login', event.detail?.reason);
		};
		window.addEventListener('auth:open-login', onOpenLogin);
		return () => window.removeEventListener('auth:open-login', onOpenLogin);
	}, [open, user]);

	return (
		<AuthOverlayContext.Provider value={{ open, close }}>
			{children}
			{openState.open && !user && createPortal(
				<div className="fixed inset-0 z-[1000]">
					<div
						className="absolute inset-0 bg-black/40 backdrop-blur-md transition-opacity"
						onClick={close}
					/>

					<div className="absolute inset-0 flex items-center justify-center p-4">
						<div
							role="dialog"
							aria-modal="true"
							aria-labelledby={titleId}
							aria-describedby={openState.reason ? reasonId : undefined}
							onClick={(e) => e.stopPropagation()}
							className="relative w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl border border-gray-200/60 dark:border-gray-700/60 bg-white/90 dark:bg-gray-900/90 backdrop-blur-xl shadow-2xl p-6 animate-in fade-in zoom-in-95"
						>
							<h2 id={titleId} className="text-xl font-semibold text-center mb-4 dark:text-white">
								Welcome to OpenBeam
							</h2>
							{openState.reason && (
								<p id={reasonId} className="mb-4 rounded-lg bg-primary-50 px-4 py-3 text-sm text-gray-800 dark:bg-primary-950/40 dark:text-gray-200">
									{openState.reason}
								</p>
							)}
							{/* Close */}
							<button
								aria-label="Close"
								onClick={close}
								className="absolute top-3 right-3 p-2 rounded-full bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 transition"
							>
								<X className="w-4 h-4" />
							</button>

							<GoogleOAuthProvider clientId={process.env.REACT_APP_GOOGLE_CLIENT_ID}>
								<Suspense
									fallback={
										<div className="flex justify-center py-10">
											<Loader className="animate-spin" />
										</div>
									}
								>
									{openState.mode === "login" ? (
										<LoginAuth onSwitchMode={switchMode} />
									) : (
										<SignupAuth onSwitchMode={switchMode} />
									)}
								</Suspense>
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
