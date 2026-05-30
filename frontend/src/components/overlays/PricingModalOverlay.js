import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Coins, LogIn, ShoppingCart, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useAuthOverlay } from './AuthOverlay';
import { isBrowser } from '../../utils/browser';

const DEFAULT_STATE = {
    open: false,
    reason: 'upload',
    message: '',
    requiredTokens: null,
    tokenBalance: null,
};

export const PricingModalOverlayContext = React.createContext({
    open: () => {},
    close: () => {},
});

export const PricingModalOverlayProvider = ({ children }) => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const { open: openAuthOverlay } = useAuthOverlay();
    const [state, setState] = useState(DEFAULT_STATE);

    const open = useCallback((payload = {}) => {
        setState({
            open: true,
            reason: payload?.reason || 'upload',
            message: payload?.message || '',
            requiredTokens:
                Number.isFinite(Number(payload?.requiredTokens))
                    ? Number(payload.requiredTokens)
                    : null,
            tokenBalance:
                Number.isFinite(Number(payload?.tokenBalance))
                    ? Number(payload.tokenBalance)
                    : (Number.isFinite(Number(user?.tokenBalance)) ? Number(user.tokenBalance) : null),
        });
    }, [user?.tokenBalance]);

    const close = useCallback(() => setState(DEFAULT_STATE), []);

    const onLogin = useCallback(() => {
        close();
        openAuthOverlay('login');
    }, [close, openAuthOverlay]);

    const onBuyTokens = useCallback(() => {
        close();
        navigate('/pricing#token-packs');
    }, [close, navigate]);

    const missingTokens = useMemo(() => {
        if (!Number.isFinite(state.requiredTokens) || !Number.isFinite(state.tokenBalance)) return null;
        return Math.max(0, state.requiredTokens - state.tokenBalance);
    }, [state.requiredTokens, state.tokenBalance]);

    useEffect(() => {
        if (!isBrowser) return;
        const onOpen = (event) => open(event?.detail || {});
        window.addEventListener('pricing:open-modal', onOpen);
        return () => window.removeEventListener('pricing:open-modal', onOpen);
    }, [open]);

    useEffect(() => {
        if (!isBrowser || !state.open) return;
        const onEsc = (e) => {
            if (e.key === 'Escape') close();
        };
        window.addEventListener('keydown', onEsc);
        return () => window.removeEventListener('keydown', onEsc);
    }, [state.open, close]);

    return (
        <PricingModalOverlayContext.Provider value={{ open, close }}>
            {children}
            {isBrowser && state.open && createPortal(
                <div className="fixed inset-0 z-[1100]">
                    <div className="absolute inset-0 bg-black/45 backdrop-blur-sm" onClick={close} />
                    <div className="absolute inset-0 flex items-center justify-center p-4">
                        <div
                            onClick={(e) => e.stopPropagation()}
                            className="relative w-full max-w-md rounded-2xl border border-gray-200/70 dark:border-gray-700/70 bg-white/95 dark:bg-gray-900/95 shadow-2xl p-6"
                        >
                            <button
                                aria-label="Close"
                                onClick={close}
                                className="absolute top-3 right-3 p-2 rounded-full bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700"
                            >
                                <X className="h-4 w-4" />
                            </button>

                            <div className="flex items-center gap-2 mb-4">
                                <div className="h-9 w-9 rounded-xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                                    <Coins className="h-5 w-5 text-blue-600 dark:text-blue-300" />
                                </div>
                                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Continue Upload</h3>
                            </div>

                            <p className="text-sm text-gray-700 dark:text-gray-300">
                                {state.message || 'Sign in and purchase tokens to continue uploading with premium limits and settings.'}
                            </p>

                            {(Number.isFinite(state.requiredTokens) || Number.isFinite(state.tokenBalance)) && (
                                <div className="mt-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 p-3 text-sm text-gray-700 dark:text-gray-200">
                                    {Number.isFinite(state.requiredTokens) && (
                                        <p>Required: <span className="font-semibold">{state.requiredTokens}</span> tokens</p>
                                    )}
                                    {Number.isFinite(state.tokenBalance) && (
                                        <p>Balance: <span className="font-semibold">{state.tokenBalance}</span> tokens</p>
                                    )}
                                    {Number.isFinite(missingTokens) && missingTokens > 0 && (
                                        <p>Missing: <span className="font-semibold text-red-600 dark:text-red-400">{missingTokens}</span> tokens</p>
                                    )}
                                </div>
                            )}

                            <div className="mt-5 flex flex-col sm:flex-row gap-2">
                                {!user && (
                                    <button
                                        type="button"
                                        onClick={onLogin}
                                        className="inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 bg-gray-900 text-white hover:bg-black dark:bg-gray-100 dark:text-gray-900 dark:hover:bg-white"
                                    >
                                        <LogIn className="h-4 w-4" />
                                        Login
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={onBuyTokens}
                                    className="inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 bg-blue-600 text-white hover:bg-blue-700"
                                >
                                    <ShoppingCart className="h-4 w-4" />
                                    Purchase Tokens
                                </button>
                            </div>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </PricingModalOverlayContext.Provider>
    );
};

export const usePricingModalOverlay = () => React.useContext(PricingModalOverlayContext);
