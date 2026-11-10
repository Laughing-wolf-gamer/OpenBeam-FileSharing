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
        const toTokenCount = value => {
            if (typeof value !== 'number' && typeof value !== 'string') return null;
            if (typeof value === 'string' && !value.trim()) return null;
            const count = Number(value);
            return Number.isFinite(count) && count >= 0 ? count : null;
        };
        const requiredTokens = toTokenCount(payload?.requiredTokens);
        const tokenBalance = toTokenCount(payload?.tokenBalance ?? user?.tokenBalance);
        // A purchase prompt needs a known cost and a confirmed shortfall.
        if (requiredTokens === null || tokenBalance === null || tokenBalance >= requiredTokens) return;
        if (user && !user.emailVerifiedAt && tokenBalance === 0) {
            setState(DEFAULT_STATE);
            window.dispatchEvent(new CustomEvent('email-verification:recommend'));
            return;
        }
        setState({
            open: true,
            reason: payload?.reason || 'upload',
            message: payload?.message || '',
            requiredTokens,
            tokenBalance,
        });
    }, [user]);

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
					<div
						className="absolute inset-0 bg-black/50 dark:bg-black/80 backdrop-blur-sm"
						onClick={close}
					/>

					<div className="absolute inset-0 flex items-center justify-center p-4">
						<div
							onClick={(e) => e.stopPropagation()}
							className="
								relative
								w-full
								max-w-md
								overflow-hidden
								rounded-3xl
								border
								border-primary-200/70
								dark:border-white/10
								bg-white
								dark:bg-neutral-950
								shadow-2xl
							"
						>
							{/* Top Glow */}
							<div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-br from-primary-500/15 via-violet-500/10 to-transparent pointer-events-none" />

							{/* Close */}
							<button
								aria-label="Close"
								onClick={close}
								className="
									absolute
									right-3
									top-3
									z-10
									flex
									h-9
									w-9
									items-center
									justify-center
									rounded-full
									bg-white/80
									text-neutral-600
									shadow-sm
									hover:bg-neutral-100
									dark:bg-white/10
									dark:text-white
									dark:hover:bg-white/15
								"
							>
								<X className="h-4 w-4" />
							</button>

							<div className="relative p-5 sm:p-6">
								{/* Header */}
								<div className="flex items-start gap-4 pr-8">
									<div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary-500 to-violet-600 shadow-lg shadow-primary-500/20">
										<Coins className="h-6 w-6 text-white" />
									</div>

									<div>
										<p className="text-xs font-bold uppercase tracking-wide text-primary-600 dark:text-primary-300">
											Tokens Required
										</p>

										<h3 className="mt-1 text-xl font-black text-neutral-900 dark:text-white">
											Continue your upload
										</h3>

										<p className="mt-1 text-sm text-neutral-600 dark:text-white/60">
											You’re almost there. Add tokens to unlock this upload and keep your premium settings active.
										</p>
									</div>
								</div>

								{/* Message */}
								{state.message && (
									<div className="mt-4 rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3 dark:border-white/10 dark:bg-white/5">
										<p className="text-sm text-neutral-700 dark:text-white/70">
											{state.message}
										</p>
									</div>
								)}

								{/* Token Summary */}
								{(Number.isFinite(state.requiredTokens) || Number.isFinite(state.tokenBalance)) && (
									<div className="mt-5 grid grid-cols-2 gap-3">
										{Number.isFinite(state.requiredTokens) && (
											<div className="rounded-2xl border border-neutral-200 bg-white px-4 py-3 dark:border-white/10 dark:bg-white/5">
												<p className="text-xs text-neutral-500 dark:text-white/50">
													Required
												</p>

												<p className="mt-1 text-2xl font-black text-neutral-900 dark:text-white">
													{state.requiredTokens}
												</p>

												<p className="text-xs text-neutral-500 dark:text-white/50">
													tokens
												</p>
											</div>
										)}

										{Number.isFinite(state.tokenBalance) && (
											<div className="rounded-2xl border border-neutral-200 bg-white px-4 py-3 dark:border-white/10 dark:bg-white/5">
												<p className="text-xs text-neutral-500 dark:text-white/50">
													Balance
												</p>

												<p className="mt-1 text-2xl font-black text-neutral-900 dark:text-white">
													{state.tokenBalance}
												</p>

												<p className="text-xs text-neutral-500 dark:text-white/50">
													tokens
												</p>
											</div>
										)}
									</div>
								)}

								{/* Missing Tokens */}
								{Number.isFinite(missingTokens) && missingTokens > 0 && (
									<div className="mt-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 dark:border-amber-500/20 dark:bg-amber-500/10">
										<p className="text-sm font-bold text-amber-800 dark:text-amber-300">
											You need {missingTokens} more tokens.
										</p>

										<p className="mt-1 text-xs text-amber-700 dark:text-amber-400">
											Purchase a token pack once and use it whenever you need extra upload power.
										</p>
									</div>
								)}

								{/* Benefits */}
								<div className="mt-4 grid gap-2 text-sm text-neutral-600 dark:text-white/60">
									<div className="flex items-center gap-2">
										<span className="h-1.5 w-1.5 rounded-full bg-primary-500" />
										<span>Use premium upload settings</span>
									</div>

									<div className="flex items-center gap-2">
										<span className="h-1.5 w-1.5 rounded-full bg-primary-500" />
										<span>Keep your files moving without reducing limits</span>
									</div>

									<div className="flex items-center gap-2">
										<span className="h-1.5 w-1.5 rounded-full bg-primary-500" />
										<span>Tokens stay in your account for future uploads</span>
									</div>
								</div>

								{/* CTA */}
								<div className="mt-6 flex flex-col gap-2">
									<button
										type="button"
										onClick={onBuyTokens}
										className="
											inline-flex
											h-11
											items-center
											justify-center
											gap-2
											rounded-xl
											bg-gradient-to-r
											from-primary-500
											to-violet-600
											px-4
											text-sm
											font-bold
											text-white
											shadow-lg
											shadow-primary-500/20
											hover:opacity-95
										"
									>
										<ShoppingCart className="h-4 w-4" />
										Get More Tokens
									</button>

									{!user && (
										<button
											type="button"
											onClick={onLogin}
											className="
												inline-flex
												h-10
												items-center
												justify-center
												gap-2
												rounded-xl
												border
												border-neutral-200
												bg-white
												px-4
												text-sm
												font-semibold
												text-neutral-800
												hover:bg-neutral-50
												dark:border-white/10
												dark:bg-white/5
												dark:text-white
												dark:hover:bg-white/10
											"
										>
											<LogIn className="h-4 w-4" />
											Login first
										</button>
									)}
								</div>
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
