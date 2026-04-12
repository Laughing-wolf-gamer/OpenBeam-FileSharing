import { useState, useMemo, useCallback, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useSettings } from '../../contexts/SettingContext';
import { useAuthOverlay } from '../overlays/AuthOverlay';
import GuestEmailSection from '../common/GuestEmailSection';
import AdvancedToggleSection from '../common/AdvancedToggleSection';
import UploadSection from '../common/UploadSection';
import TurnstilWidget from '../auth/TurnstilWidget';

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
	deleteAfterFirstView,
	setDeleteAfterFirstView,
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
	const [verifyError, setVerifyError] = useState('');
	const { user } = useAuth();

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
					setShowAdvanced={setShowAdvanced}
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
					deleteAfterFirstView={deleteAfterFirstView}
					setDeleteAfterFirstView={setDeleteAfterFirstView}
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
						setVerifyError('');
					}}
					onError={() => {
						setIsHuman(false);
						setVerifyError('Verification failed. Please try again.');
					}}
				/>
				{verifyError && (
					<div className="text-red-500 text-sm mt-2">{verifyError}</div>
				)}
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