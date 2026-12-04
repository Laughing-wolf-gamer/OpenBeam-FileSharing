import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
	Check,
	CreditCard,
	Star,
	Zap,
	Crown,
	Sparkles,
	ArrowRight,
	Lock,
	Loader2,
	FileUp,
	CalendarClock,
	Image,
	Users,
} from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { useLocation } from 'react-router-dom';

import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';

import axiosInstance from '../utils/axiosInstance';
import { useAuth } from '../contexts/AuthContext';
import { useAuthOverlay } from '../components/overlays/AuthOverlay';
import { isBrowser } from '../utils/browser';

import { fetchPricingPlans } from '../store-slice/pricing-slice';
import { SUBSCRIPTION_FEATURES } from '../utils/subscriptionEntitlements';

import { useToast } from '../hooks/use-toast';
import logger from '../utils/logger.utils';
import SEOManager from '../hooks/SEOManager';
import { CLIENT_URL } from '../config';
import CheckoutConfirmation from '../components/layouts/CheckoutConfirmation';

const BASE_CURRENCY = process.env.REACT_APP_CURRENCY || 'INR';

const ENTITLEMENT_LABELS = {
	[SUBSCRIPTION_FEATURES.WORKSPACE_CREATE]: 'Collaborative Workspaces',
	[SUBSCRIPTION_FEATURES.FILE_REPLACE_KEEP_LINK]: 'Replace Files Without Changing Links',
	[SUBSCRIPTION_FEATURES.FILE_LIFECYCLE_ADVANCED]: 'Advanced File Controls (expiry, locks, access limits)',
};

const ALL_ENTITLEMENT_KEYS = Object.keys(ENTITLEMENT_LABELS);

const PREMIUM_FEATURES = [
	{
		icon: FileUp,
		title: 'Replace files and keep the same link',
		description: 'Upload a new version of a file and let recipients download it from the link you already shared.',
	},
	{
		icon: CalendarClock,
		title: 'Update file expiration',
		description: 'Change the expiration date and time for a file after you share it.',
	},
	{
		icon: Image,
		title: 'Customize download pages',
		description: 'Give recipients a branded download page with your own background image, colors, and logo.',
	},
	{
		icon: Users,
		title: 'Create collaborative workspaces',
		description: 'Create a shared workspace to organize files and collaborate with your team.',
	},
];

const normalizeSubscriptionType = (value, fallback = 'monthly') => {
	const raw = String(value || '').trim().toLowerCase();
	if (['monthly', 'month', 'mo'].includes(raw)) return 'monthly';
	if (['yearly', 'year', 'annual', 'annually', 'yr'].includes(raw)) return 'yearly';
	return fallback;
};

const formatPrice = (plan, { currency = BASE_CURRENCY, rate = 1 } = {}) => {
	const basePrice = Number(plan?.price);
	if (!Number.isFinite(basePrice)) return '';

	const converted = basePrice * (Number.isFinite(rate) && rate > 0 ? rate : 1);

	try {
		return new Intl.NumberFormat(undefined, {
			style: 'currency',
			currency: String(currency || BASE_CURRENCY).toUpperCase(),
			minimumFractionDigits: 0,
			maximumFractionDigits: 2,
		}).format(converted);
	} catch {
		return `${converted.toFixed(2)} ${currency}`;
	}
};
const cardVariants = {
	hidden: { opacity: 0, y: 20 },
	show: (i) => ({
		opacity: 1,
		y: 0,
		transition: {
			delay: i * 0.08,
			duration: 0.35,
		},
	}),
};

export const PricingPage = () => {
	const dispatch = useDispatch();

	const { user } = useAuth();
	const { open } = useAuthOverlay();

	const location = useLocation();
	const checkoutLock = useRef(false);

	const { toast } = useToast();

	const { plans, loading, error } = useSelector((s) => s.pricing);

	const [checkoutLoadingId, setCheckoutLoadingId] = useState(null);
	const [subscriptionTypeFilter, setSubscriptionTypeFilter] = useState('monthly');

	// Regional currency detection
	const [userCurrency, setUserCurrency] = useState(BASE_CURRENCY);
	const [exchangeRate, setExchangeRate] = useState(1);
	const [currencyLoading, setCurrencyLoading] = useState(true);

	useEffect(() => {
		dispatch(fetchPricingPlans());
	}, [dispatch]);

	useEffect(() => {
		let cancelled = false;
		axiosInstance.get('/pricing/user-currency').then((res) => {
				if (cancelled) return;
				const { currency, rate } = res.data || {};
				if (currency) setUserCurrency(currency);
				if (Number.isFinite(rate) && rate > 0) setExchangeRate(rate);
			})
			.catch((error) => {logger.warn('Failed to fetch user currency');})
			.finally(() => {
				if (!cancelled) setCurrencyLoading(false);
			});
		return () => { cancelled = true; };
	}, []);



	useEffect(() => {
		if (!isBrowser) return;

		if (location?.hash !== '#token-packs') return;

		const el = document.getElementById('token-packs');

		if (el) {
			el.scrollIntoView({
				behavior: 'smooth',
				block: 'start',
			});
		}
	}, [location?.hash, loading, plans]);

	const visiblePlans = useMemo(() => {
		const list = Array.isArray(plans) ? plans : [];

		return list.filter((p) => p?.visible !== false);
	}, [plans]);

	const subscriptionPlans = useMemo(
		() =>
			visiblePlans.filter(
				(p) => p?.priceType !== 'one-time'
			),
		[visiblePlans]
	);

	const availableSubscriptionTypes = useMemo(() => {
		const types = new Set(
			subscriptionPlans.map((plan) => normalizeSubscriptionType(plan?.billingPeriod, '')).filter(Boolean)
		);
		return Array.from(types);
	}, [subscriptionPlans]);

	useEffect(() => {
		if (!availableSubscriptionTypes.length) return;
		if (availableSubscriptionTypes.includes(subscriptionTypeFilter)) return;
		if (availableSubscriptionTypes.includes('monthly')) {
			setSubscriptionTypeFilter('monthly');
			return;
		}
		setSubscriptionTypeFilter(availableSubscriptionTypes[0]);
	}, [availableSubscriptionTypes, subscriptionTypeFilter]);

	const filteredSubscriptionPlans = useMemo(
		() =>
			subscriptionPlans.filter(
				(plan) => normalizeSubscriptionType(plan?.billingPeriod, '') === subscriptionTypeFilter
			),
		[subscriptionPlans, subscriptionTypeFilter]
	);

	const tokenPlans = useMemo(
		() =>
			visiblePlans.filter(
				(p) => p?.priceType === 'one-time'
			),
		[visiblePlans]
	);

	const startCheckout = useCallback(
		async (plan) => {
			if (checkoutLock.current) return;
			if (!isBrowser) {
				toast({
					title: 'Checkout unavailable',
					description:
						'Purchases can only be made from the web app.',
					variant: 'destructive',
				});

				return;
			}

			if (!plan?._id) {
				toast({
					title: 'Invalid plan',
					description:
						'The selected plan is invalid. Please try again.',
					variant: 'destructive',
				});

				return;
			}

			if (!user) {
				open('signup', plan.priceType === 'one-time'
					? 'Use an OpenBeam account to buy tokens and track your balance.'
					: 'Use an OpenBeam account to subscribe and manage your premium plan.');
				return;
			}

			setCheckoutLoadingId(plan._id);
			checkoutLock.current = true;

			try {
				const selectedSubscriptionType = normalizeSubscriptionType(
					plan?.billingPeriod,
					subscriptionTypeFilter
				);
				const intentKey = `${Date.now()}-${crypto.randomUUID()}`;
				const tryStart = async (customerPhone) =>
					axiosInstance.post('/pricing/create-checkout-session', {
						planId: plan._id,
						customerPhone,
						paymentCurrency: userCurrency,
						subscriptionType: plan?.priceType === 'one-time' ? undefined : selectedSubscriptionType,
					}, { headers: { 'X-Checkout-Intent': intentKey } });

				let data;
				try {
					const response = await tryStart(undefined);
					data = response?.data;
				} catch (err) {
					const msg = String(err?.response?.data?.message || err?.message || '');
					const needsPhone = msg.toLowerCase().includes('phone') || msg.toLowerCase().includes('customer_phone');
					if (!needsPhone || typeof window === 'undefined') throw err;

					const phone = window.prompt('Enter phone number for payment');
					if (!phone) throw err;

					const retryResponse = await tryStart(phone);
					data = retryResponse?.data;
				}

				// Legacy fallback: if backend still returns a URL, redirect.
				if (data?.url) {
					window.location.href = data.url;
					return;
				}

				// Dodo path
				if (data?.provider === 'dodo' && data?.checkoutUrl) {
					window.location.href = data.checkoutUrl;
					return;
				}

				throw new Error('Unexpected checkout response');
			} catch (e) {
				toast({
					title: 'Checkout error',
					description:
						e?.response?.data?.message ||
						'An error occurred while starting checkout.',
					variant: 'destructive',
				});
			} finally {
				checkoutLock.current = false;
				setCheckoutLoadingId(null);
			}
		},
		[open, user, userCurrency, subscriptionTypeFilter, toast]
	);

	const tokenBalance = Number(user?.tokenBalance || 0);
	const hasActiveSubscription = Boolean(
		user?.hasActiveSubscription
	);

	return (
		<div className="relative overflow-hidden bg-white dark:bg-neutral-950">
			<CheckoutConfirmation />
			<SEOManager
				title="Pricing and Plans | OpenBeam"
				description="Compare OpenBeam plans and explore same-link file replacement, expiration controls, and branded download pages."
				canonical={`${CLIENT_URL}/pricing`}
			/>
			<div className="absolute inset-0 overflow-hidden pointer-events-none">
				<div className="absolute top-0 left-1/2 h-[420px] w-[420px] -translate-x-1/2 rounded-full bg-primary-500/10 blur-3xl" />
				<div className="absolute bottom-0 right-0 h-[260px] w-[260px] rounded-full bg-blue-500/10 blur-3xl" />
			</div>

			<div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 md:pt-6 pb-20">
				<div className="text-center max-w-4xl mx-auto py-4 md:py-6">
					<motion.div
						initial={{ opacity: 0, y: 10 }}
						animate={{ opacity: 1, y: 0 }}
						className="
							inline-flex
							items-center
							gap-2
							rounded-full
							border
							border-primary-500/20
							bg-primary-500/10
							px-4
							py-2
							text-sm
							font-medium
							text-primary-700
							dark:text-primary-300
						"
					>

						<Sparkles className="h-4 w-4" />

						Unlock Premium Features

					</motion.div>

					<motion.h3
						initial={{ opacity: 0, y: 20 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ delay: 0.1 }}
						className="
							mt-4
							text-4xl
							md:text-5xl
							font-black
							tracking-tight
							leading-tight
							text-gray-900
							dark:text-white
						"
					>

						Simple Pricing

						<span className="block bg-gradient-to-r from-primary-500 to-blue-500 bg-clip-text text-transparent">

							For Everyone

						</span>

					</motion.h3>

					<motion.p
						initial={{ opacity: 0, y: 20 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ delay: 0.15 }}
						className="
							mt-4
							text-base
							md:text-lg
							text-gray-600
							dark:text-gray-300
							leading-relaxed
							max-w-2xl
							mx-auto
						"
					>

						Buy tokens instantly and unlock premium upload features whenever you need them.

					</motion.p>

					{/* USER STATUS */}
					<div className="mt-5 flex justify-center">

						<div
							className="
								rounded-2xl
								border
								border-primary-500/10
								bg-white/70
								dark:bg-neutral-900/60
								backdrop-blur-xl
								px-6
								py-4
								shadow-xl
								transition-all
								duration-300
								hover:border-primary-400/40
								hover:shadow-[0_20px_60px_rgba(99,102,241,0.20)]
							"
						>

							{user ? (

								<div className="flex flex-col sm:flex-row items-center gap-4">

									<div className="flex items-center gap-2">

										<div
											className={`h-3 w-3 rounded-full ${
												hasActiveSubscription
													? 'bg-green-500'
													: 'bg-yellow-500'
											}`}
										/>

										<span className="text-sm font-medium text-gray-700 dark:text-gray-300">

											{hasActiveSubscription
												? 'Premium User'
												: 'Free Plan'}

										</span>

									</div>

									<div className="hidden sm:block h-5 w-px bg-gray-300 dark:bg-neutral-700" />

									<div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">

										<span className="h-4 w-4 text-primary-500">
											◎
										</span>

										<span className="font-semibold">
											{tokenBalance}
										</span>

										Tokens

									</div>

									<div className="hidden sm:block h-5 w-px bg-gray-300 dark:bg-neutral-700" />

									<div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">

										<CreditCard className="h-3.5 w-3.5" />

										{currencyLoading ? (
											<span className="inline-block h-3 w-10 animate-pulse rounded bg-gray-200 dark:bg-neutral-700" />
										) : (
											<span>
												Prices in <strong>{userCurrency}</strong>
											</span>
										)}

									</div>

								</div>

							) : (

								<p className="text-sm text-gray-600 dark:text-gray-300">

									Sign in to purchase subscriptions or token packs.

								</p>

							)}

						</div>

					</div>

					{error ? (

						<div className="mt-5 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400">

							{String(error)}

						</div>

					) : null}

				</div>
				<section aria-labelledby="premium-features-heading" className="my-10">
					<h2 id="premium-features-heading" className="mb-5 text-center text-2xl font-bold text-gray-900 dark:text-white sm:text-3xl">
						Premium features
					</h2>
					<ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
						{PREMIUM_FEATURES.map(({ icon: Icon, title, description }) => (
							<li key={title} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
								<div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-primary-500/10 text-primary-700 dark:text-primary-300">
									<Icon className="h-5 w-5" aria-hidden="true" />
								</div>
								<h3 className="font-semibold text-gray-900 dark:text-white">{title}</h3>
								<p className="mt-2 text-sm leading-relaxed text-gray-600 dark:text-gray-400">{description}</p>
							</li>
						))}
					</ul>
				</section>
				{subscriptionPlans.length > 0 ? (
					<section className="mt-6" id ="subscriptions">

						<div className="text-center">

							<h2 className="text-3xl md:text-4xl font-black text-gray-900 dark:text-white">

								Subscription Plans

							</h2>

							<p className="mt-3 text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">

								Choose monthly or yearly subscriptions with the same premium benefits.

							</p>

							{availableSubscriptionTypes.length > 0 ? (
								<div className="mt-5 inline-flex rounded-full border border-gray-200 bg-white p-1 shadow-sm dark:border-neutral-700 dark:bg-neutral-900">
									{['monthly', 'yearly'].map((type) => {
										const isEnabled = availableSubscriptionTypes.includes(type);
										const isActive = subscriptionTypeFilter === type;
										return (
											<button
												key={type}
												type="button"
												disabled={!isEnabled}
												onClick={() => setSubscriptionTypeFilter(type)}
												className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
													isActive
														? 'bg-primary-600 text-white'
														: 'text-gray-600 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40 dark:text-gray-300 dark:hover:bg-neutral-800'
												}`}
											>
												{type === 'monthly' ? 'Monthly' : 'Yearly'}
											</button>
										);
									})}
								</div>
							) : null}

							{hasActiveSubscription ? (

								<p className="mt-3 inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-400/10 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300">

									<Lock className="h-3.5 w-3.5" />

									Active subscription detected. Subscription checkout is locked.

								</p>

							) : null}

						</div>

						<div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">

							{filteredSubscriptionPlans.map((plan, idx) => (

								<motion.div
									key={plan._id || idx}
									custom={idx}
									initial="hidden"
									animate="show"
									variants={cardVariants}
									whileHover={{
										y: -10,
										scale: 1.02,
									}}
									transition={{
										type: 'spring',
										stiffness: 220,
										damping: 18,
									}}
								>

									<Card
										className={`
											group
											relative
											h-full
											overflow-hidden
											rounded-[32px]
											border
											backdrop-blur-2xl
											transition-all
											duration-500
											${
												plan.popular
													? `
														border-yellow-400/40
														bg-gradient-to-b
														from-yellow-500/10
														to-orange-500/5
														shadow-[0_20px_80px_rgba(251,191,36,0.20)]
													`
													: `
														border-primary-500/10
														bg-white/80
														dark:bg-neutral-900/80
														shadow-[0_10px_50px_rgba(99,102,241,0.10)]
													`
											}
											hover:border-primary-400/40
											hover:shadow-[0_20px_80px_rgba(99,102,241,0.25)]
										`}
									>

										{/* POPULAR */}
										{plan.popular ? (

											<div className="absolute left-1/2 top-5 z-30 -translate-x-1/2">

												<div className="flex items-center gap-1 rounded-full border border-yellow-300/30 bg-gradient-to-r from-yellow-400 to-orange-500 px-4 py-1.5 text-xs font-black uppercase tracking-wide text-white shadow-[0_10px_30px_rgba(251,191,36,0.35)]">

													<Star className="h-3.5 w-3.5 fill-white" />

													Most Popular

												</div>

											</div>

										) : null}

										{/* BACKGROUND */}
										<div className="absolute inset-0 bg-gradient-to-br from-primary-500/10 via-transparent to-violet-500/10 opacity-80" />

										<div className="absolute -top-20 right-[-60px] h-56 w-56 rounded-full bg-primary-500/20 blur-3xl" />

										<CardHeader className="relative z-10 px-7 pt-10 pb-5">

											{/* ICON */}
											<div className="flex justify-center">

												<div
													className={`
														flex
														h-20
														w-20
														items-center
														justify-center
														rounded-[28px]
														text-white
														shadow-[0_10px_40px_rgba(99,102,241,0.35)]
														${
															plan.popular
																? 'bg-gradient-to-br from-yellow-400 to-orange-500'
																: 'bg-gradient-to-br from-primary-500 to-violet-600'
														}
													`}
												>

													<Crown className="h-10 w-10" />

												</div>

											</div>

											{/* NAME */}
											<CardTitle className="mt-6 text-center text-3xl font-black tracking-tight text-gray-900 dark:text-white">

												{plan.name}

											</CardTitle>

											{/* PRICE */}
											<div className="mt-8 text-center">

												<div className="flex items-end justify-center gap-2">

													<span className="text-6xl font-black tracking-tight text-gray-900 dark:text-white">

														{formatPrice(plan, {
															currency: userCurrency,
															rate: exchangeRate,
														})}

													</span>

													<span className="mb-2 text-lg font-semibold text-gray-500 dark:text-gray-400">

														/{normalizeSubscriptionType(plan?.billingPeriod) === 'yearly' ? 'year' : 'month'}

													</span>

												</div>

												{plan.originalPrice &&
												plan.originalPrice > plan.price ? (

													<div className="mt-3 flex items-center justify-center gap-3">

														<span className="text-lg text-gray-400 line-through">

															{formatPrice(
																{
																	price: plan.originalPrice,
																},
																{
																	currency: userCurrency,
																	rate: exchangeRate,
																}
															)}

														</span>

														<span className="rounded-full bg-green-500/10 px-3 py-1 text-xs font-bold text-green-600 dark:text-green-400">

															Save{' '}
															{Math.round(
																((plan.originalPrice - plan.price) /
																	plan.originalPrice) *
																	100
															)}
															%

														</span>

													</div>

												) : null}

											</div>

											{/* TOKENS */}
											<div className="mt-8 flex justify-center">

												<div className="inline-flex items-center gap-2 rounded-full bg-primary-500/10 px-5 py-2">

													<Zap className="h-4 w-4 text-primary-500" />

													<span className="text-sm font-bold text-primary-600 dark:text-primary-400">

														{plan.tokenAmount || 0} Tokens Included

													</span>

												</div>

											</div>

											{/* DESCRIPTION */}
											<p className="mt-6 text-center text-sm leading-relaxed text-gray-600 dark:text-gray-400">

												{plan.description}

											</p>

											{/* Trial / recurring tokens */}
											<div className="flex items-center gap-3">
												<div className="flex h-5 w-5 items-center justify-center rounded-full bg-green-500/10">
													<Check className="h-3.5 w-3.5 text-green-500" />
												</div>
												<span className="text-sm text-gray-700 dark:text-gray-300">
													{Number(plan?.trialDays) > 0
														? `${Number(plan.trialDays)}-day free trial included`
															: `Recurring ${normalizeSubscriptionType(plan?.billingPeriod)} tokens`}
												</span>
											</div>

											{/* Admin-configured plan feature text */}
											{Array.isArray(plan.features) && plan.features.length > 0
												? plan.features.map((feature) => (
													<div key={feature} className="flex items-center gap-3">
														<div className="flex h-5 w-5 items-center justify-center rounded-full bg-green-500/10">
															<Check className="h-3.5 w-3.5 text-green-500" />
														</div>
														<span className="text-sm text-gray-700 dark:text-gray-300">{feature}</span>
													</div>
												))
												: [
													'Premium upload limits',
													'Priority processing',
												  ].map((feature) => (
													<div key={feature} className="flex items-center gap-3">
														<div className="flex h-5 w-5 items-center justify-center rounded-full bg-green-500/10">
															<Check className="h-3.5 w-3.5 text-green-500" />
														</div>
														<span className="text-sm text-gray-700 dark:text-gray-300">{feature}</span>
													</div>
												  ))
											}

											{/* Entitlement unlock/lock rows */}
											{ALL_ENTITLEMENT_KEYS.length > 0 && (
												<>
													<div className="mt-4 mb-2 border-t border-gray-200/60 dark:border-neutral-700/60 pt-3">
														<span className="text-xs font-semibold uppercase tracking-widest text-gray-400 dark:text-gray-500">
															Premium Feature Access
														</span>
													</div>

													{ALL_ENTITLEMENT_KEYS.map((key) => {
														const unlocked = Array.isArray(plan.entitlements) && plan.entitlements.includes(key);
														return (
															<div key={key} className={`flex items-center gap-3 ${unlocked ? '' : 'opacity-50'}`}>
																<div
																	className={`flex h-5 w-5 items-center justify-center rounded-full ${
																		unlocked ? 'bg-green-500/10' : 'bg-gray-200/60 dark:bg-neutral-700/60'
																	}`}
																>
																	{unlocked
																		? <Check className="h-3.5 w-3.5 text-green-500" />
																		: <Lock className="h-3 w-3 text-gray-400 dark:text-gray-500" />
																	}
																</div>
																<span className={`text-sm ${
																	unlocked
																		? 'text-gray-700 dark:text-gray-300'
																		: 'text-gray-400 dark:text-gray-600 line-through'
																}`}>
																	{ENTITLEMENT_LABELS[key]}
																</span>
															</div>
														);
													})}
												</>
											)}
										</CardHeader>

										<CardContent className="relative z-10 px-7 pb-7">

											<Button
												fullWidth
												disabled={hasActiveSubscription || checkoutLoadingId === plan._id}
												onClick={() => startCheckout(plan)}
												className={`
													group/btn
													relative
													h-14
													overflow-hidden
													rounded-2xl
													border-0
													text-base
													font-black
													tracking-wide
													text-white
													transition-all
													duration-300
													hover:scale-[1.02]
													${
														plan.popular
															? `
																bg-gradient-to-r
																from-yellow-400
																to-orange-500
																shadow-[0_10px_40px_rgba(251,191,36,0.35)]
															`
															: `
																bg-gradient-to-r
																from-primary-500
																to-violet-600
																shadow-[0_10px_40px_rgba(99,102,241,0.35)]
															`
													}
												`}
											>

												<div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full transition-transform duration-1000 group-hover/btn:translate-x-full" />

												<div className="relative z-10 flex items-center justify-center">

													{hasActiveSubscription ? (

														<>
															<Lock className="mr-2 h-5 w-5" />
															Locked
														</>

													) : checkoutLoadingId === plan._id ? (

														<>
															<Loader2 className="mr-2 h-5 w-5 animate-spin" />

															Processing...

														</>

													) : (

														<>
															<Crown className="mr-2 h-5 w-5" />

															{plan.buttonText || 'Subscribe Now'}

															<ArrowRight className="ml-2 h-5 w-5" />
														</>

													)}

												</div>

											</Button>

										</CardContent>

									</Card>

								</motion.div>

							))}

						</div>

					</section>
				) : null}

				{/* TOKEN PACKS */}
			<section className="mt-2" id="token-packs">

					<div className="text-center">

						<h2 className="text-3xl md:text-4xl font-black text-gray-900 dark:text-white">

							Token Packs

						</h2>

						<p className="mt-3 text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">

							Pay once and instantly unlock premium uploads, faster processing and advanced features.

						</p>

					</div>

					<div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">

						{tokenPlans.map((plan, idx) => (

							<motion.div
								key={plan._id || idx}
								custom={idx}
								initial="hidden"
								animate="show"
								variants={cardVariants}
								whileHover={{
									y: -10,
									scale: 1.02,
								}}
								transition={{
									type: 'spring',
									stiffness: 220,
									damping: 18,
								}}
							>

								<Card
									className="
										group
										relative
										h-full
										overflow-hidden
										rounded-[32px]
										border
										border-primary-500/10
										bg-white/80
										dark:bg-neutral-900/80
										backdrop-blur-2xl
										shadow-[0_10px_50px_rgba(99,102,241,0.10)]
										transition-all
										duration-500
										hover:border-primary-400/40
										hover:shadow-[0_20px_80px_rgba(99,102,241,0.25)]
									"
								>
									{/* Popular Badge */}
									{plan.popular ? (
										<div className="absolute left-1/2 top-5 z-30 -translate-x-1/2">
											<div className="flex items-center gap-1 rounded-full border border-yellow-300/30 bg-gradient-to-r from-yellow-400 to-orange-500 px-4 py-1.5 text-xs font-black uppercase tracking-wide text-white shadow-[0_10px_30px_rgba(251,191,36,0.35)]">
												<Star className="h-3.5 w-3.5 fill-white" />
												Popular
											</div>
										</div>
									) : null}
									{/* Background Glow */}
									<div className="absolute inset-0 bg-gradient-to-br from-primary-500/10 via-transparent to-violet-500/10 opacity-80" />

									{/* Floating Glow */}
									<div className="absolute -top-20 right-[-60px] h-56 w-56 rounded-full bg-primary-500/20 blur-3xl" />

									{/* Shine */}
									<div className="absolute inset-0 opacity-[0.03] bg-[radial-gradient(circle_at_top_right,black,transparent_40%)]" />

									{/* Save Badge */}
									{plan.originalPrice &&
									plan.originalPrice > plan.price ? (

										<div className="absolute right-5 top-5 z-20">

											<div className="rounded-full bg-green-500/10 border border-green-500/20 px-4 py-1.5 text-xs font-bold text-green-600 dark:text-green-400 backdrop-blur-xl">

												Save{' '}
												{Math.round(
													((plan.originalPrice - plan.price) /
														plan.originalPrice) *
														100
												)}
												%

											</div>

										</div>

									) : null}

									<CardHeader className="relative z-10 px-7 pt-8 pb-4">

										{/* Top Icon */}
										<div className="flex justify-center">

											<div className="flex h-20 w-20 items-center justify-center rounded-[28px] bg-gradient-to-br from-primary-500 to-violet-600 text-white shadow-[0_10px_40px_rgba(99,102,241,0.35)]">

												<Zap className="h-10 w-10" />

											</div>

										</div>

										{/* Plan Name */}
										<CardTitle className="mt-6 text-center text-2xl font-black tracking-tight text-gray-900 dark:text-white">

											{plan.name}

										</CardTitle>

										{/* Tokens */}
										<div className="mt-8 text-center">

											<div className="text-7xl font-black leading-none tracking-tight text-transparent bg-gradient-to-b from-primary-500 to-violet-700 bg-clip-text">

												{plan.tokenAmount || 0}

											</div>

											<div className="mx-auto mt-4 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-primary-500 to-violet-600 px-6 py-2 shadow-lg">

												<Sparkles className="h-4 w-4 text-yellow-300" />

												<span className="text-sm font-black tracking-[0.35em] text-white">

													TOKENS

												</span>

												<Sparkles className="h-4 w-4 text-yellow-300" />

											</div>

										</div>

										{/* Description */}
										<p className="mt-6 text-center text-sm leading-relaxed text-gray-600 dark:text-gray-400">

											{plan.description}

										</p>

										{/* Price */}
										<div className="mt-8 text-center">

											<div className="flex items-end justify-center gap-3">

												<span className="text-5xl font-black tracking-tight text-gray-900 dark:text-white">

													{formatPrice(plan, {
														currency: userCurrency,
														rate: exchangeRate,
													})}

												</span>

												{plan.originalPrice && plan.originalPrice > plan.price ? (

													<span className="mb-1 text-xl text-gray-400 line-through">

														{formatPrice(
															{
																price: plan.originalPrice,
															},
															{
																currency: userCurrency,
																rate: exchangeRate,
															}
														)}

													</span>

												) : null}

											</div>

											<div className="mt-4 inline-flex items-center gap-2 rounded-full bg-green-500/10 px-4 py-2">

												<Check className="h-4 w-4 text-green-500" />

												<span className="text-xs font-bold uppercase tracking-wide text-green-600 dark:text-green-400">

													One-Time Purchase

												</span>

											</div>

										</div>

									</CardHeader>

									<CardContent className="relative z-10 px-7 pb-7">

										<Button
											fullWidth
											disabled={checkoutLoadingId === plan._id}
											onClick={() => startCheckout(plan)}
											className="
												group/btn
												relative
												h-14
												overflow-hidden
												rounded-2xl
												border-0
												bg-gradient-to-r
												from-primary-500
												to-violet-600
												text-base
												font-black
												tracking-wide
												text-white
												shadow-[0_10px_40px_rgba(99,102,241,0.35)]
												transition-all
												duration-300
												hover:scale-[1.02]
												hover:shadow-[0_15px_50px_rgba(99,102,241,0.45)]
											"
										>

											<div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full transition-transform duration-1000 group-hover/btn:translate-x-full" />

											<div className="relative z-10 flex items-center justify-center">

												{checkoutLoadingId === plan._id ? (

													<>
														<Loader2 className="mr-2 h-5 w-5 animate-spin" />
														Processing...
													</>

												) : (

													<>
														<CreditCard className="mr-2 h-5 w-5" />

														{plan.buttonText || 'Buy Tokens'}

														<ArrowRight className="ml-2 h-5 w-5" />
													</>

												)}

											</div>

										</Button>

									</CardContent>

								</Card>

							</motion.div>

						))}

					</div>

				</section>

			</div>

		</div>
	);
};
