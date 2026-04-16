import { lazy } from "react";
import { ProgressBar } from "../ui/ProgressBar";

const DownloadHeader = lazy (()=> import ("./DownloadHeader"));
const PasswordUnlockSection = lazy (()=> import ("./PasswordUnlockSection"));
const AccessRequestSection = lazy (()=> import ("./AccessRequestSection"));
const FileInfoSection = lazy (()=> import ("./FileInfoSection"));
const DownloadCard = ({
	downloadSpeed,
	downloadEta,
	isUnlocked,
	isPasswordCorrect,
	share,
	encrypted,
	unlockTime,
	unlockCountdown,
	password,
	setPassword,
	passwordError,
	unlockFiles,
	requiredAccess,
	isAccessVerified,
	otpSentAccess,
	requestAccess,
	requestAccessLoading,
	accessOtp,
	setAccessOtp,
	verifyAccessOtp,
	accessOtpError,
	otp,
	formatHtmlWithImageResize,
	downloadProgress,
	downloadInChunk,
	expirationText,
}) => (
	<div className="bg-white dark:bg-slate-900/95 shadow-xl shadow-slate-900/5 border border-slate-100/80 dark:border-slate-800 rounded-2xl p-4 sm:p-6 space-y-4">
		<div
			className='max-h-[60vh] overflow-y-auto my-auto custom-scroll p-5'
		>
			<DownloadHeader
				isUnlocked={isUnlocked}
				downloadSpeed={downloadSpeed}
				downloadEta={downloadEta}
			/>
			{typeof downloadProgress === 'number' && downloadProgress > 0 && (
				<ProgressBar value={downloadProgress} />
			)}
			<div className="mt-1">
				{(!isPasswordCorrect && encrypted) ? (
					<PasswordUnlockSection
						password={password}
						setPassword={setPassword}
						passwordError={passwordError}
						unlockFiles={unlockFiles}
						unlockTime={unlockTime}
						unlockCountdown={unlockCountdown}
					/>
				) : requiredAccess && !isAccessVerified ? (
					<AccessRequestSection
						requiredAccess={requiredAccess}
						requestAccessLoading={requestAccessLoading}
						otpSentAccess={otpSentAccess}
						isAccessVerified={isAccessVerified}
						requestAccess={requestAccess}
						accessOtp={accessOtp}
						setAccessOtp={setAccessOtp}
						verifyAccessOtp={verifyAccessOtp}
						accessOtpError={accessOtpError}
						otp={otp}
						share={share}
						formatHtmlWithImageResize={formatHtmlWithImageResize}
						downloadProgress={downloadProgress}
						unlockTime={unlockTime}
						unlockCountdown={unlockCountdown}
						downloadInChunk={downloadInChunk}
						expirationText={expirationText}
					/>
				) : (
					<FileInfoSection
						share={share}
						formatHtmlWithImageResize={formatHtmlWithImageResize}
						downloadProgress={downloadProgress}
						unlockTime={unlockTime}
						unlockCountdown={unlockCountdown}
						downloadInChunk={downloadInChunk}
						expirationText={expirationText}
					/>
				)}
			</div>
		</div>
	</div>
);
export default DownloadCard;