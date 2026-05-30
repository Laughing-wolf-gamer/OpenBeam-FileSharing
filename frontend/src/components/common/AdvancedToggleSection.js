import { useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Button } from '../ui/Button';
import { ChevronUp, Clock, Shield, Lock } from 'lucide-react';
import ToggleSwitch from './ToggleSwitch';
import { Input } from '../ui/Input';
import { useNavigate } from 'react-router-dom';

const AdvancedToggleSection = ({
	showAdvanced,
	setShowAdvanced,
	showNewDot = false,
	showFeatureDot,
	onFeatureUsed,
	canUsePremiumAdvanced = false,
	tokenBalance = 0,
	hasActiveSubscription = false,
	unlockTime,
	setUnlockTime,
	isLocked,
	setIsLocked,
	isEncrypted,
	toggleEncryption,
	password,
	setPassword,
	deleteAfterDownload,
	setDeleteAfterDownload,
	maxAccesses,
	setMaxAccesses,
	autoExtend,
	setAutoExtend,
	autoExtendThreshold,
	setAutoExtendThreshold,
	autoExtendBy,
	setAutoExtendBy,
	inactivityDays,
	setInactivityDays,
	requiredAccess,
	setRequiredAccess,
	user,
	Setting,
}) => {
	const navigate = useNavigate();
	const premiumDisabled = !user || !canUsePremiumAdvanced;
	const premiumTitle = premiumDisabled ? 'Requires Premium or tokens (click to buy tokens)' : undefined;
	const showTokenCosts = Boolean(user) && !hasActiveSubscription;
	const renderTokenCost = useCallback(
		(cost) => {
			const n = Number(cost);
			if (!showTokenCosts) return null;
			if (!Number.isFinite(n) || n <= 0) return null;
			return (
				<span className="text-[11px] text-gray-500 dark:text-gray-400">({n} token{n === 1 ? '' : 's'})</span>
			);
		},
		[showTokenCosts]
	);

	const openTokenPurchase = useCallback(() => {
		navigate('/pricing#token-packs');
	}, [navigate]);

	const PremiumClickOverlay = useCallback(
		({ label }) =>
			premiumDisabled ? (
				<button
					type="button"
					className="absolute inset-0 z-10 cursor-pointer bg-transparent"
					onClick={(e) => {
						e.preventDefault();
						e.stopPropagation();
						openTokenPurchase();
					}}
					aria-label={label}
					title="Buy tokens to unlock premium settings"
				/>
			) : null,
		[premiumDisabled, openTokenPurchase]
	);
	const NewBadge = () => (
		<span
			className="
				inline-flex
				items-center
				justify-center

				h-5
				min-w-[38px]

				px-1.5

				rounded-full

				bg-red-500
				text-white

				text-[9px]
				font-bold
				leading-none

				whitespace-nowrap
				flex-shrink-0

				animate-pulse
			"
		>
			NEW
		</span>
	);

	const PremiumBadge = () => (
		<span
			className="
				inline-flex
				items-center
				justify-center

				px-2
				py-0.5

				rounded-full

				border
				border-amber-300
				dark:border-amber-700/60

				bg-amber-50
				dark:bg-amber-900/30

				text-[10px]
				font-semibold
				tracking-wide
				uppercase

				text-amber-700
				dark:text-amber-200

				whitespace-nowrap
				flex-shrink-0
			"
		>
			Premium
		</span>
	);

	const toggleAdvancedOptions = useCallback(() => {
		setShowAdvanced((prev) => !prev);
	}, [setShowAdvanced]);

	const handleDeleteAfterDownloadToggle = useCallback(() => {
		onFeatureUsed?.('deleteAfterDownload');
		setDeleteAfterDownload((v) => !v);
	}, [onFeatureUsed, setDeleteAfterDownload]);

	const handleRequiredAccessToggle = useCallback(() => {
		onFeatureUsed?.('requiredAccess');
		setRequiredAccess((v) => !v);
	}, [onFeatureUsed, setRequiredAccess]);

	const handleMaxAccessesChange = useCallback((e) => {
		onFeatureUsed?.('maxAccesses');
		setMaxAccesses(e.target.value);
	}, [onFeatureUsed, setMaxAccesses]);

	const handleInactivityDaysChange = useCallback((e) => {
		onFeatureUsed?.('inactivityDays');
		setInactivityDays(e.target.value);
	}, [onFeatureUsed, setInactivityDays]);

	const handleAutoExtendToggle = useCallback(() => {
		onFeatureUsed?.('autoExtend');
		setAutoExtend((v) => !v);
	}, [onFeatureUsed, setAutoExtend]);

	const handleAutoExtendThresholdChange = useCallback((e) => {
		onFeatureUsed?.('autoExtendThreshold');
		setAutoExtendThreshold(e.target.value);
	}, [onFeatureUsed, setAutoExtendThreshold]);

	const handleAutoExtendByChange = useCallback((e) => {
		onFeatureUsed?.('autoExtendBy');
		setAutoExtendBy(e.target.value);
	}, [onFeatureUsed, setAutoExtendBy]);

	const handleIsLockedToggle = useCallback(() => {
		onFeatureUsed?.('isLocked');
		setIsLocked((v) => !v);
	}, [onFeatureUsed, setIsLocked]);

	const handleUnlockTimeChange = useCallback((e) => {
		onFeatureUsed?.('unlockTime');
		setUnlockTime(e.target.value);
	}, [onFeatureUsed, setUnlockTime]);

	const handleEncryptionToggle = useCallback(() => {
		onFeatureUsed?.('isEncrypted');
		toggleEncryption?.();
	}, [onFeatureUsed, toggleEncryption]);

	const handlePasswordChange = useCallback((e) => {
		onFeatureUsed?.('password');
		setPassword(e.target.value);
	}, [onFeatureUsed, setPassword]);

	return (
	<div className={`${!user ? 'pointer-events-none opacity-0' : ''}`}>
		{/* Toggle Button */}
		<div className="mb-5">
			<Button
				variant="outline"
				size="sm"
				className="
					w-full
					rounded-2xl
					border
					border-gray-200
					dark:border-gray-700

					bg-white
					dark:bg-gray-900

					px-4
					py-3

					flex
					items-center
					justify-between

					shadow-sm
					hover:shadow-md

					transition-all
				"
				onClick={toggleAdvancedOptions}
			>
				<div className="flex items-center gap-3 min-w-0">
					<div
						className="
							w-9
							h-9
							rounded-xl

							bg-primary-100
							dark:bg-primary-900/30

							flex
							items-center
							justify-center
						"
					>
						<ChevronUp
							className={`
								h-4
								w-4
								transition-transform
								duration-300
								text-primary-600

								${showAdvanced ? 'rotate-180' : ''}
							`}
						/>
					</div>

					<div className="text-left min-w-0">
						<p
							className="
								text-sm
								font-semibold
								text-gray-900
								dark:text-white
								truncate
							"
						>
							Advanced Options
						</p>

						<p
							className="
								text-xs
								text-gray-500
								dark:text-gray-400
							"
						>
							Smart expiry, encryption & premium controls
						</p>
					</div>
				</div>

				{showNewDot && !showAdvanced ? (
					<span
						className="
							h-2.5
							w-2.5
							rounded-full
							bg-red-500
							animate-pulse
							flex-shrink-0
						"
					/>
				) : null}
			</Button>
		</div>

		{/* Premium Info */}
		{showAdvanced &&
		user &&
		!hasActiveSubscription ? (
			<div
				className="
					mb-4
					rounded-xl
					border
					border-amber-200
					dark:border-amber-800

					bg-amber-50
					dark:bg-amber-950/20

					p-2

					text-xs
					text-amber-700
					dark:text-amber-300
				"
			>
				<div className="flex flex-wrap items-center gap-2">
					<PremiumBadge />

					<span>
						Balance:
						<span className="font-semibold ml-1">
							{Number(tokenBalance) || 0}
						</span>
					</span>

					<span className="opacity-70">
						•
					</span>

					<span>
						Premium settings consume tokens
					</span>
				</div>
			</div>
		) : null}

		<AnimatePresence>
			{showAdvanced && (
				<motion.div
					key="advanced-options"
					initial={{
						opacity: 0,
						height: 0,
						y: -10,
					}}
					animate={{
						opacity: 1,
						height: 'auto',
						y: 0,
					}}
					exit={{
						opacity: 0,
						height: 0,
						y: -10,
					}}
					transition={{
						duration: 0.25,
					}}
					className="
						overflow-hidden
						space-y-6
					"
				>
					{/* Section */}
					<div
						className="
							rounded-2xl
							border
							border-gray-200
							dark:border-gray-800

							bg-white
							dark:bg-gray-900

							p-3
							shadow-sm
						"
					>
						<div className="mb-5">
							<h3
								className="
									text-sm
									font-semibold
									text-gray-900
									dark:text-white
								"
							>
								Smart Expiry & Ephemeral
							</h3>

							<p
								className="
									text-xs
									text-gray-500
									dark:text-gray-400
									mt-1
								"
							>
								Configure automatic cleanup,
								access rules and expiration
								behavior.
							</p>
						</div>

						<div
							className="
								w-full flex-wrap space-x-2 space-y-4
							"
						>
							{/* CARD */}
							<div
								className="
									w-full
									rounded-2xl
									border
									border-amber-200
									dark:border-amber-800

									bg-amber-50/60
									dark:bg-amber-950/10

									p-4

									overflow-hidden
								"
							>
								<div
									className="
										flex
										w-full
										flex-col
										sm:flex-row
										sm:items-start
										sm:justify-between
										gap-4
									"
								>
									<div className="min-w-0 flex-1">
										<div
											className="
												flex
												flex-wrap
												items-center
												gap-2
											"
										>
											<p
												className="
													text-sm
													font-semibold
													text-gray-900
													dark:text-white
												"
											>
												Delete After Download
											</p>

											<PremiumBadge />

											{renderTokenCost(1)}

											{premiumDisabled ? (
												<Lock
													className="
														h-3
														w-3
														text-amber-500
														flex-shrink-0
													"
												/>
											) : null}

											{showFeatureDot?.(
												'deleteAfterDownload'
											) ? (
												<NewBadge />
											) : null}
										</div>

										<p
											className="
												mt-1
												text-xs
												text-gray-500
												dark:text-gray-400
											"
										>
											File gets deleted after
											first successful
											download.
										</p>
									</div>

									<ToggleSwitch
										value={
											deleteAfterDownload
										}
										onChange={handleDeleteAfterDownloadToggle}
										disabled={premiumDisabled}
									/>
								</div>

								<PremiumClickOverlay label="Buy tokens to unlock Delete After Download" />
							</div>

							{/* PREMIUM CARD */}
							<div
								className="
									relative
									w-full
									rounded-2xl
									border
									border-amber-200
									dark:border-amber-800

									bg-amber-50/60
									dark:bg-amber-950/10

									p-4

									overflow-hidden
								"
							>
								<div
									className="
										w-full
										flex
										flex-col
										sm:flex-row
										sm:items-start
										sm:justify-between
										gap-4
									"
								>
									<div className="min-w-0 flex-1">
										<div
											className="
												flex
												flex-wrap
												items-center
												gap-2
											"
										>
											<p
												className="
													text-sm
													font-semibold
													text-gray-900
													dark:text-white
												"
											>
												Required Access
											</p>

											<PremiumBadge />

											{renderTokenCost(
												1
											)}

											{premiumDisabled ? (
												<Lock
													className="
														h-3
														w-3
														text-amber-500
														flex-shrink-0
													"
												/>
											) : null}

											{showFeatureDot?.(
												'requiredAccess'
											) ? (
												<NewBadge />
											) : null}
										</div>

										<p
											className="
												mt-1
												text-xs
												text-gray-500
												dark:text-gray-400
											"
										>
											Restrict access to
											specific users only.
										</p>
									</div>

									<ToggleSwitch
										value={
											requiredAccess
										}
										onChange={handleRequiredAccessToggle}
										disabled={
											premiumDisabled
										}
									/>
								</div>

								<PremiumClickOverlay label="Buy tokens to unlock Required Access" />
							</div>

							{/* MAX ACCESS */}
							<div
								className="
									relative
									w-full
									rounded-2xl
									border
									border-gray-200
									dark:border-gray-800

									bg-gray-50
									dark:bg-gray-800/40
									p-4
								"
							>
								<div
									className="
										flex
										flex-wrap
										items-center
										gap-2
										mb-3
									"
								>
									<p
										className="
											text-sm
											font-semibold
											text-gray-900
											dark:text-white
										"
									>
										Max Accesses
									</p>

									<PremiumBadge />

									{renderTokenCost(1)}

									{showFeatureDot?.(
										'maxAccesses'
									) ? (
										<NewBadge />
									) : null}
								</div>

								<Input
									type="number"
									min="1"
									value={maxAccesses}
									onChange={handleMaxAccessesChange}
									disabled={
										premiumDisabled
									}
									placeholder="e.g. 10"
								/>

								<PremiumClickOverlay label="Buy tokens to unlock Max Accesses" />
							</div>

							{/* INACTIVITY */}
							<div
								className="
									relative

									rounded-2xl
									border
									border-gray-200
									dark:border-gray-800

									bg-gray-50
									dark:bg-gray-800/40

									p-4
								"
							>
								<div
									className="
										flex
										flex-wrap
										items-center
										gap-2
										mb-3
									"
								>
									<p
										className="
											text-sm
											font-semibold
											text-gray-900
											dark:text-white
										"
									>
										Inactivity Days
									</p>

									<PremiumBadge />

									{renderTokenCost(1)}

									{showFeatureDot?.(
										'inactivityDays'
									) ? (
										<NewBadge />
									) : null}
								</div>

								<Input
									type="number"
									min="1"
									value={inactivityDays}
									onChange={handleInactivityDaysChange}
									disabled={
										premiumDisabled
									}
									placeholder="e.g. 7"
								/>

								<PremiumClickOverlay label="Buy tokens to unlock Inactivity Days" />
							</div>

							{/* AUTO EXTEND TOGGLE */}
							<div
								className="
									relative
									rounded-2xl
									border
									border-amber-200
									dark:border-amber-800
									bg-amber-50/60
									dark:bg-amber-950/10
									p-4
								"
							>
								<div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
									<div className="min-w-0 flex-1">
										<div className="flex flex-wrap items-center gap-2">
											<p className="text-sm font-semibold text-gray-900 dark:text-white">Auto Extend Near Expiry</p>
											<PremiumBadge />
											{renderTokenCost(1)}
											{premiumDisabled ? (
												<Lock className="h-3 w-3 text-amber-500 flex-shrink-0" />
											) : null}
											{showFeatureDot?.('autoExtend') ? <NewBadge /> : null}
										</div>
										<p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
											Automatically extend link validity before expiration.
										</p>
									</div>

									<ToggleSwitch
										value={autoExtend}
										onChange={handleAutoExtendToggle}
										disabled={premiumDisabled}
									/>
								</div>
								<PremiumClickOverlay label="Buy tokens to unlock Auto Extend" />
							</div>

							{/* AUTO EXTEND THRESHOLD */}
							<div
								className="
									relative
									rounded-2xl
									border
									border-gray-200
									dark:border-gray-800
									bg-gray-50
									dark:bg-gray-800/40
									p-4
								"
							>
								<div className="flex flex-wrap items-center gap-2 mb-3">
									<p className="text-sm font-semibold text-gray-900 dark:text-white">Auto Extend Threshold (Days)</p>
									<PremiumBadge />
									{showFeatureDot?.('autoExtendThreshold') ? <NewBadge /> : null}
								</div>
								<Input
									type="number"
									min="1"
									value={autoExtendThreshold}
									onChange={handleAutoExtendThresholdChange}
									disabled={premiumDisabled}
									title={premiumTitle}
									placeholder="e.g. 5"
								/>
								<PremiumClickOverlay label="Buy tokens to unlock Auto Extend Threshold" />
							</div>

							{/* AUTO EXTEND BY */}
							<div
								className="
									relative
									rounded-2xl
									border
									border-gray-200
									dark:border-gray-800
									bg-gray-50
									dark:bg-gray-800/40
									p-4
								"
							>
								<div className="flex flex-wrap items-center gap-2 mb-3">
									<p className="text-sm font-semibold text-gray-900 dark:text-white">Auto Extend By</p>
									<PremiumBadge />
									{showFeatureDot?.('autoExtendBy') ? <NewBadge /> : null}
								</div>
								<Input
									type="text"
									value={autoExtendBy}
									onChange={handleAutoExtendByChange}
									disabled={premiumDisabled}
									title={premiumTitle}
									placeholder="e.g. 1d"
								/>
								<PremiumClickOverlay label="Buy tokens to unlock Auto Extend By" />
							</div>
						</div>
					</div>

					{/* ACCESS & ENCRYPTION */}
					<div
						className="
							rounded-2xl
							border
							border-gray-200
							dark:border-gray-800
							bg-white
							dark:bg-gray-900
							p-4
							sm:p-5
							shadow-sm
						"
					>
						<div className="mb-5">
							<h3 className="text-sm font-semibold text-gray-900 dark:text-white">Access Lock & Encryption</h3>
							<p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
								Set unlock time and optional encryption password.
							</p>
						</div>

						<div className="space-y-4">
							<div className="relative rounded-2xl border border-amber-200 dark:border-amber-800 bg-amber-50/60 dark:bg-amber-950/10 p-4">
								<div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
									<div className="min-w-0 flex-1">
										<div className="flex flex-wrap items-center gap-2">
											<p className="text-sm font-semibold text-gray-900 dark:text-white">Set Unlock Time</p>
											<PremiumBadge />
											{renderTokenCost(1)}
											{premiumDisabled ? <Lock className="h-3 w-3 text-amber-500 flex-shrink-0" /> : null}
											{showFeatureDot?.('isLocked') ? <NewBadge /> : null}
										</div>
										<p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Control when this upload becomes downloadable.</p>
									</div>
									<ToggleSwitch
										value={isLocked}
										onChange={handleIsLockedToggle}
										disabled={premiumDisabled}
									/>
								</div>
								<PremiumClickOverlay label="Buy tokens to unlock Set Unlock Time" />
							</div>

							{isLocked && (
								<div className="relative rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/40 p-4">
									<div className="flex flex-wrap items-center gap-2 mb-3">
										<p className="text-sm font-semibold text-gray-900 dark:text-white">Unlock Time</p>
										<PremiumBadge />
										{showFeatureDot?.('unlockTime') ? <NewBadge /> : null}
									</div>
									<Input
										type="datetime-local"
										value={unlockTime}
										onChange={handleUnlockTimeChange}
										disabled={premiumDisabled}
										title={premiumTitle}
									/>
									<PremiumClickOverlay label="Buy tokens to unlock Unlock Time" />
								</div>
							)}

							<div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/40 p-4">
								<div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
									<div className="min-w-0 flex-1">
										<div className="flex flex-wrap items-center gap-2">
											<p className="text-sm font-semibold text-gray-900 dark:text-white">Enable Encryption</p>
											{showFeatureDot?.('isEncrypted') ? <NewBadge /> : null}
										</div>
										<p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Protect downloads with an encryption password.</p>
									</div>
									<ToggleSwitch
										value={isEncrypted}
										onChange={handleEncryptionToggle}
										disabled={!user}
									/>
								</div>

								{isEncrypted && (
									<div className="mt-3">
										<div className="flex flex-wrap items-center gap-2 mb-3">
											<p className="text-sm font-semibold text-gray-900 dark:text-white">Encryption Password</p>
											{showFeatureDot?.('password') ? <NewBadge /> : null}
										</div>
										<Input
											disabled={!user}
											type="text"
											value={password}
											onChange={handlePasswordChange}
											placeholder="Password for encryption"
										/>
									</div>
								)}
							</div>
						</div>
					</div>
				</motion.div>
			)}
		</AnimatePresence>
	</div>
);
};

export default AdvancedToggleSection;