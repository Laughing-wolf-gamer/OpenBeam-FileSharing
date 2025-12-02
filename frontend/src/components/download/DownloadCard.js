import React from "react";
import DownloadHeader from "./DownloadHeader";
import PasswordUnlockSection from "./PasswordUnlockSection";
import AccessRequestSection from "./AccessRequestSection";
import FileInfoSection from "./FileInfoSection";
import { ProgressBar } from "../ui/ProgressBar";
import { formatBytes } from "../../utils/fileUtils";

const DownloadCard = ({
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
	<div className="bg-white dark:bg-gray-900 shadow-lg rounded-xl p-4 sm:p-6">
		<DownloadHeader isUnlocked={isUnlocked} />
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
				ProgressBar={ProgressBar}
				File={File}
				formatBytes={formatBytes}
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
);

export default DownloadCard;