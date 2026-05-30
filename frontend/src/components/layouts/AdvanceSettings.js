import { useState, useMemo, useCallback, useEffect, lazy } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useSettings } from '../../contexts/SettingContext';
import { useAuthOverlay } from '../overlays/AuthOverlay';
import { RotateCcw } from 'lucide-react';
import { Button } from '../ui/Button';

const GuestEmailSection = lazy(()=> import('../common/GuestEmailSection'))
const AdvancedToggleSection = lazy(()=> import('../common/AdvancedToggleSection'))
const UploadSection = lazy(()=> import('../common/UploadSection'))
const TurnstilWidget = lazy(()=> import('../auth/TurnstilWidget'))

const AdvanceSettings = ({
	uploadType = 'file',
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
	uploadingFolder,
	folderUploadProgress,
	files,
	uploading,
	progresses,
	totalProgress,
	handleSubmit,
	uploadButtonClassName = '',
	handleHumanVerify,
}) => {
	const { open } = useAuthOverlay();
	const [showAdvanced, setShowAdvanced] = useState(false);
	const { Setting } = useSettings();
	const [guestEmail, setGuestEmail] = useState('');
	const [emailError, setEmailError] = useState('');
	const [isHuman, setIsHuman] = useState(false);
	const { user } = useAuth();
	const tokenBalance = user?.tokenBalance ?? 0;
	const hasActiveSubscription = !!user?.hasActiveSubscription;
	const canUsePremiumAdvanced = hasActiveSubscription || tokenBalance > 0;
	const isPremiumUser = useMemo(() => {
		if (!user) return false;
		if (user.role === 'admin' || user.role === 'superadmin') return true;
		return Boolean(user.hasActiveSubscription);
	}, [user]);

	const estimatedBaseUploadTokenCost = useMemo(() => {
		const raw = process.env.REACT_APP_UPLOAD_BASE_TOKEN_COST;
		const n = raw == null ? 0 : Number(raw);
		if (!Number.isFinite(n) || n <= 0) return 0;
		return Math.floor(n);
	}, []);

	const estimatedPremiumFeatureTokenCost = useMemo(() => {
		const raw = process.env.REACT_APP_UPLOAD_PREMIUM_TOKEN_COST;
		const n = raw == null ? 1 : Number(raw);
		if (!Number.isFinite(n) || n < 0) return 1;
		return Math.floor(n);
	}, []);

	const folderTokenMultiplierEstimate = useMemo(() => {
		const raw = process.env.REACT_APP_UPLOAD_FOLDER_TOKEN_MULTIPLIER;
		const n = raw == null ? 1 : Number(raw);
		if (!Number.isFinite(n) || n <= 0) return 1;
		return Math.floor(n);
	}, []);

	const premiumFeatureCountEstimate = useMemo(() => {
		if (!user) return 0;
		let count = 0;
		if (deleteAfterDownload) count += 1;
		if (isLocked) count += 1;
		if (autoExtend) count += 1;
		if (requiredAccess) count += 1;
		if (Number.isFinite(Number(maxAccesses)) && Number(maxAccesses) > 0) count += 1;
		if (Number.isFinite(Number(inactivityDays)) && Number(inactivityDays) > 0) count += 1;
		return count;
	}, [
		autoExtend,
		deleteAfterDownload,
		inactivityDays,
		isLocked,
		maxAccesses,
		requiredAccess,
		user,
	]);

	const estimatedTotalFiles = useMemo(() => {
		if (uploadType === 'folder') {
			const n = Number(uploadingFolder?.length || 0);
			return Number.isFinite(n) && n > 0 ? n : 1;
		}
		const n = Number(files?.length || 0);
		return Number.isFinite(n) && n > 0 ? n : 1;
	}, [files?.length, uploadType, uploadingFolder?.length]);

	const estimatedTokensPerFile = useMemo(() => {
		if (!user || isPremiumUser) return 0;
		const premiumPerFileCost = premiumFeatureCountEstimate * estimatedPremiumFeatureTokenCost;
		const basePlusPremium = Math.max(0, estimatedBaseUploadTokenCost + premiumPerFileCost);
		if (uploadType === 'folder') {
			return Math.max(0, basePlusPremium * folderTokenMultiplierEstimate);
		}
		return basePlusPremium;
	}, [
		estimatedBaseUploadTokenCost,
		estimatedPremiumFeatureTokenCost,
		folderTokenMultiplierEstimate,
		isPremiumUser,
		premiumFeatureCountEstimate,
		uploadType,
		user,
	]);

	const estimatedRequiredTokens = useMemo(() => {
		if (!user || isPremiumUser) return 0;
		return Math.max(0, estimatedTokensPerFile * estimatedTotalFiles);
	}, [estimatedTokensPerFile, estimatedTotalFiles, isPremiumUser, user]);

	const advancedDotKey = useMemo(() => {
		if (!user) return null;
		const id = user?._id || user?.id || user?.email;
		if (!id) return null;
		return `openbeam:advanced-settings-used:${id}`;
	}, [user]);

	const featureKeyBase = useMemo(() => {
		if (!user) return null;
		const id = user?._id || user?.id || user?.email;
		if (!id) return null;
		return `openbeam:advanced-setting-feature-used:${id}`;
	}, [user]);

	const [hasUsedAdvanced, setHasUsedAdvanced] = useState(true);
	const FEATURES = useMemo(
		() => [
			'deleteAfterDownload',
			'requiredAccess',
			'maxAccesses',
			'inactivityDays',
			'autoExtend',
			'autoExtendThreshold',
			'autoExtendBy',
			'isLocked',
			'unlockTime',
			'isEncrypted',
			'password',
		],
		[]
	);
	const [unusedAdvancedFeatures, setUnusedAdvancedFeatures] = useState(() => new Set(FEATURES));

	useEffect(() => {
		if (!advancedDotKey) {
			setHasUsedAdvanced(true);
			return;
		}
		try {
			const raw = window.localStorage.getItem(advancedDotKey);
			setHasUsedAdvanced(raw === '1');
		} catch {
			setHasUsedAdvanced(true);
		}
	}, [advancedDotKey]);

	useEffect(() => {
		if (!featureKeyBase) {
			setUnusedAdvancedFeatures(new Set());
			return;
		}
		try {
			const next = new Set();
			for (const f of FEATURES) {
				const raw = window.localStorage.getItem(`${featureKeyBase}:${f}`);
				if (raw !== '1') next.add(f);
			}
			setUnusedAdvancedFeatures(next);
		} catch {
			setUnusedAdvancedFeatures(new Set());
		}
	}, [featureKeyBase, FEATURES]);

	const markAdvancedFeatureUsed = useCallback(
		(feature) => {
			if (!featureKeyBase || !feature) return;
			try {
				window.localStorage.setItem(`${featureKeyBase}:${feature}`, '1');
			} catch {}
			setUnusedAdvancedFeatures((prev) => {
				if (!prev || prev.size === 0) return prev;
				if (!prev.has(feature)) return prev;
				const next = new Set(prev);
				next.delete(feature);
				return next;
			});
		},
		[featureKeyBase]
	);

	const showAdvancedFeatureDot = useCallback(
		(feature) => Boolean(feature && unusedAdvancedFeatures?.has?.(feature)),
		[unusedAdvancedFeatures]
	);

	const setShowAdvancedWithTrack = useCallback(
		(next) => {
			setShowAdvanced((prev) => {
				const resolved = typeof next === 'function' ? next(prev) : next;
				if (resolved && advancedDotKey && !hasUsedAdvanced) {
					try {
						window.localStorage.setItem(advancedDotKey, '1');
					} catch {}
					setHasUsedAdvanced(true);
				}
				return resolved;
			});
		},
		[advancedDotKey, hasUsedAdvanced]
	);

	const isValidEmail = useMemo(
		() => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guestEmail),
		[guestEmail]
	);

	const handleUpload = useCallback(
		async (e) => {
			e.preventDefault();
			if (!user) {
				if (!isValidEmail) {
					setEmailError('Enter a valid email to continue');
					return;
				}
				await handleSubmit?.(guestEmail.trim());
				return;
			}
			await handleSubmit?.(user.email);
		},
		[user, guestEmail, isValidEmail, handleSubmit]
	);

	useEffect(() => {
		handleHumanVerify?.(isHuman);
	}, [isHuman, handleHumanVerify]);

	useEffect(() => {
		if (!user) {
			if (
				(uploadType === 'file' && files.length === 0) ||
				(uploadType === 'folder' && uploadingFolder.length === 0)
			) {
				setGuestEmail('');
				setEmailError('');
			}
		}
	}, [user, files, uploadingFolder, uploadType]);

	return (
		<div className="relative">
			{!user ? (
				<GuestEmailSection
					guestEmail={guestEmail}
					setGuestEmail={setGuestEmail}
					emailError={emailError}
					setEmailError={setEmailError}
					open={open}
					Setting={Setting}
				/>
			) :(
				<AdvancedToggleSection
					showAdvanced={showAdvanced}
					setShowAdvanced={setShowAdvancedWithTrack}
					showNewDot={!hasUsedAdvanced}
					showFeatureDot={showAdvancedFeatureDot}
					onFeatureUsed={markAdvancedFeatureUsed}
					canUsePremiumAdvanced={canUsePremiumAdvanced}
					tokenBalance={tokenBalance}
					hasActiveSubscription={hasActiveSubscription}
					unlockTime={unlockTime}
					setUnlockTime={setUnlockTime}
					isLocked={isLocked}
					setIsLocked={setIsLocked}
					isEncrypted={isEncrypted}
					toggleEncryption={toggleEncryption}
					password={password}
					setPassword={setPassword}
					deleteAfterDownload={deleteAfterDownload}
					setDeleteAfterDownload={setDeleteAfterDownload}
					maxAccesses={maxAccesses}
					setMaxAccesses={setMaxAccesses}
					autoExtend={autoExtend}
					setAutoExtend={setAutoExtend}
					autoExtendThreshold={autoExtendThreshold}
					setAutoExtendThreshold={setAutoExtendThreshold}
					autoExtendBy={autoExtendBy}
					setAutoExtendBy={setAutoExtendBy}
					inactivityDays={inactivityDays}
					setInactivityDays={setInactivityDays}
					requiredAccess={requiredAccess}
					setRequiredAccess={setRequiredAccess}
					user={user}
					Setting={Setting}
				/>
			)}

			{/* Human Verification */}
			<div className="mb-6">
				<TurnstilWidget
					onVerify={(ok) => {
						setIsHuman(!!ok);
					}}
					onError={() => {
						setIsHuman(false);
					}}
				/>
			</div>
			<UploadSection
				uploadType={uploadType}
				handleUpload={handleUpload}
				uploading={uploading}
				files={files}
				progresses={progresses}
				totalProgress={totalProgress}
				uploadButtonClassName={uploadButtonClassName}
				uploadingFolder={uploadingFolder}
				folderUploadProgress={folderUploadProgress}
				disableUpload={!isHuman}
			/>
		</div>
	);
};

export default AdvanceSettings;