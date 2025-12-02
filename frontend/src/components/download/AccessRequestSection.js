import React from "react";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { Shield } from "lucide-react";
import FileInfoSection from "./FileInfoSection";

const AccessRequestSection = ({
	requiredAccess,
	requestAccessLoading,
	otpSentAccess,
	isAccessVerified,
	requestAccess,
	accessOtp,
	setAccessOtp,
	verifyAccessOtp,
	accessOtpError,
	otp,
	share,
	formatHtmlWithImageResize,
	downloadProgress,
	unlockTime,
	unlockCountdown,
	downloadInChunk,
	expirationText,
	ProgressBar,
	File,
	formatBytes,
}) => (
	<div className="space-y-4">
		{!otpSentAccess && !isAccessVerified ? (
			<Button onClick={requestAccess} isLoading={requestAccessLoading} fullWidth leftIcon={<Shield className="h-5 w-5" />}>
				Request Access
			</Button>
		) : !isAccessVerified ? (
			<div>
				<Input
					type="text"
					value={accessOtp}
					onChange={e => setAccessOtp(e.target.value)}
					placeholder="Enter OTP"
					maxLength={6}
					error={accessOtpError}
				/>
				<Button onClick={verifyAccessOtp} fullWidth leftIcon={<Shield className="h-5 w-5" />}>Verify OTP</Button>
				{accessOtpError && <div className="text-red-600 text-xs mt-1">{accessOtpError}</div>}
			</div>
		) : (
			<div className="text-green-600 text-center font-semibold mb-4">Access Verified</div>
		)}
		{/* Show download section only after access verified */}
		{isAccessVerified && (
			<FileInfoSection
				share={share}
				formatHtmlWithImageResize={formatHtmlWithImageResize}
				downloadProgress={downloadProgress}
				unlockTime={unlockTime}
				unlockCountdown={unlockCountdown}
				downloadInChunk={downloadInChunk}
				expirationText={expirationText}
				ProgressBar={ProgressBar}
				File={File}
				formatBytes={formatBytes}
			/>
		)}
	</div>
);

export default AccessRequestSection;