import { Sparkles } from "lucide-react";
import { lazy } from "react";
import { Button } from "../ui/Button";
import PasswordUnlockSection from "./PasswordUnlockSection"
import AccessRequestSection from "./AccessRequestSection"
import FileInfoSection from "./FileInfoSection"
const DownloadHeader = lazy (()=> import ("./DownloadHeader"));
const DownloadCard = ({
	downloadSpeed,
	downloadRequested,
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
	hasBackgroundImage,
	openFeedback
}) => {
	
	return (
		<div>
			<div className={`
			shadow-xl shadow-slate-900/5 border  rounded-2xl p-4 sm:p-6 space-y-4
				${hasBackgroundImage
						? `
							backdrop-blur-xl
							bg-white dark:bg-slate-900/95
							border-white/25
						`
						: `
							bg-white dark:bg-slate-900/95
							border-slate-100/80 dark:border-slate-800
						`
					}
			
			`}>
				<div
					className='max-h-max overflow-y-auto my-auto mx-auto p-5'
				>
					<DownloadHeader
						isUnlocked={isUnlocked}
						downloadSpeed={downloadSpeed}
						downloadEta={downloadEta}
					/>
					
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
								downloadRequested ={downloadRequested}
							/>
						)}
						
					</div>
				</div>
				
			</div>
			<div className="mt-4">
			<div className="w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 shadow-sm p-4 flex flex-col gap-2">
				<div className="flex items-center gap-2">
					<Sparkles className="h-4 w-4 text-primary-500" />
					<div>
						<p className="text-sm font-medium text-slate-900 dark:text-slate-50">
							How was your download experience?
						</p>
						<p className="text-xs text-slate-500 dark:text-slate-400">
							Share quick feedback to help us improve OpenBeam.
						</p>
					</div>
				</div>
				<Button
					variant="primary"
					className="mt-2 w-full sm:w-auto"
					onClick={openFeedback}
					disabled={!share}
				>
					Give Feedback
				</Button>
			</div>
		</div>
		</div>
	)
}
export default DownloadCard;