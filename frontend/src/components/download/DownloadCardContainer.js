import React, { useState, useEffect, useRef } from "react";
import { motion, useDragControls } from "framer-motion";
import DownloadCard from "./DownloadCard";
import { formatBytes } from "../../config";
import DownloadHeader from "./DownloadHeader";
import { Download, Eye } from "lucide-react";

const COLLAPSED_WIDTH = 320;
const COLLAPSED_HEIGHT = 140;
const DownloadCardContainer = ({
	downloadRequested,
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
	hasBackgroundImage,
	openFeedback
}) => {
	const dragControls = useDragControls();

	const [isCardCollapsed, setIsCardCollapsed] = useState(false);
	const [showCollapseHint, setShowCollapseHint] = useState(true);
	const [isDesktop, setIsDesktop] = useState(false);

	const [viewportConstraints, setViewportConstraints] = useState({
		top: 0,
		left: 0,
		right: 0,
		bottom: 0,
	});

	const dragConstraintsRef = useRef(null);


	// Only show progress UI while actively downloading
	const isDownloading = downloadProgress > 0 && downloadProgress < 100;

	useEffect(() => {
		const checkScreen = () => {
			const width = window.innerWidth;
			const height = window.innerHeight;

			setIsDesktop(width >= 1024);

			setViewportConstraints({
				top: 12,
				left: 12,
				right: Math.max(12, width - COLLAPSED_WIDTH - 12),
				bottom: Math.max(12, height - COLLAPSED_HEIGHT - 12),
			});
		};

		checkScreen();

		window.addEventListener("resize", checkScreen);
		window.addEventListener("orientationchange", checkScreen);

		return () => {
			window.removeEventListener("resize", checkScreen);
			window.removeEventListener(
			"orientationchange",
			checkScreen
			);
		};
	}, []);
	useEffect(() => {
		if (!showCollapseHint) return;

		const timer = setTimeout(() => {
			setShowCollapseHint(false);
		}, 4000); // hide after 4s

		return () => clearTimeout(timer);
	}, [showCollapseHint]);

	return (
		<div
			ref={dragConstraintsRef}
			className="relative w-full flex justify-center"
		>
			<motion.div
				drag={isDesktop && isCardCollapsed}
				dragListener={false}
				dragControls={dragControls}
				dragConstraints={viewportConstraints}
				dragElastic={0}
				dragMomentum={false}
				initial={false}
				className={`
					transition-all
					duration-300
					${
					isCardCollapsed && isDesktop
						? "fixed bottom-6 right-6 z-50"
						: "relative w-full max-w-xl"
					}
				`}
				style={{
					maxWidth: isCardCollapsed ? COLLAPSED_WIDTH : 720,
					touchAction: "none",
				}}
			>
				{/* Expanded Card */}
				{!isCardCollapsed && (
					<motion.div
						initial={{ opacity: 0, y: 16 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.28 }}
						className={`
						rounded-3xl
						shadow-2xl
						border
						p-3
						relative
						overflow-hidden

						${
							hasBackgroundImage
							? "bg-white/85 backdrop-blur-xl border-white/40"
							: "bg-white dark:bg-slate-900"
						}
						`}
					>
						{hasBackgroundImage && (
							<div
								className="
								pointer-events-none
								absolute
								inset-0
								bg-gradient-to-b
								from-white/40
								via-white/20
								to-white/60
								dark:from-slate-900/40
								dark:to-slate-900/60
								"
							/>
						)}

						<div className="relative flex justify-between items-center mb-5">
							<div className="flex items-center gap-2">
								<div
								className="
									w-2.5
									h-2.5
									rounded-full
									bg-green-500
									animate-pulse
								"
								/>

								<h3 className="text-sm font-semibold text-slate-600 dark:text-slate-300">
									Download Ready
								</h3>
							</div>

							<button
								className="
								rounded-full
								px-3
								py-1
								text-xs
								font-semibold
								bg-primary-100
								dark:bg-primary-900
								text-primary-700
								dark:text-primary-300
								border
								shadow-sm
								hover:bg-primary-200
								dark:hover:bg-primary-800
								transition
								"
								onClick={() => setIsCardCollapsed(true)}
							>
								Minimize
							</button>
						</div>

						<div className="relative">
							<DownloadCard
								downloadRequested={downloadRequested}
								downloadSpeed={downloadSpeed}
								downloadEta={downloadEta}
								isUnlocked={isUnlocked}
								isPasswordCorrect={isPasswordCorrect}
								share={share}
								encrypted={encrypted}
								unlockTime={unlockTime}
								unlockCountdown={unlockCountdown}
								password={password}
								setPassword={setPassword}
								passwordError={passwordError}
								unlockFiles={unlockFiles}
								requiredAccess={requiredAccess}
								isAccessVerified={isAccessVerified}
								otpSentAccess={otpSentAccess}
								requestAccess={requestAccess}
								requestAccessLoading={requestAccessLoading}
								accessOtp={accessOtp}
								setAccessOtp={setAccessOtp}
								verifyAccessOtp={verifyAccessOtp}
								accessOtpError={accessOtpError}
								otp={otp}
								formatHtmlWithImageResize={
									formatHtmlWithImageResize
								}
								downloadProgress={downloadProgress}
								downloadInChunk={downloadInChunk}
								expirationText={expirationText}
								hasBackgroundImage={hasBackgroundImage}
								openFeedback={openFeedback}
							/>
						</div>
					</motion.div>
				)}

				{/* Collapsed Mini Widget */}
				{isCardCollapsed && (
					<motion.div
						initial={{ opacity: 0, scale: 0.92 }}
						animate={{ opacity: 1, scale: 1 }}
						transition={{ duration: 0.18 }}
						className="
							rounded-2xl
							bg-white
							dark:bg-slate-900
							border
							shadow-2xl
							overflow-hidden
							select-none
							w-full
						"
					>
						{/* Header Row */}
						<div
							className="
								flex
								items-center
								gap-3
								px-4
								py-3
							"
						>
							{/* Status indicator */}
							<div className="flex flex-col items-center">
								<div
									className={`
										w-2.5
										h-2.5
										rounded-full
										${isDownloading ? "bg-blue-500 animate-pulse" : "bg-green-500"}
									`}
								/>

								{isDownloading && (
									<span className="text-[10px] text-slate-400">
										Downloading
									</span>
								)}
							</div>

							{/* File Info */}
							<div className="flex-1 min-w-0">
								<h3
									className="
										text-sm
										font-semibold
										text-slate-700
										dark:text-slate-200
										truncate
									"
									title={share?.filename}
								>
									{share?.filename || "Your file is ready"}
								</h3>

								<div className="flex items-center gap-2 text-xs text-slate-500">
									{share?.size && (
										<span>{formatBytes(share.size)}</span>
									)}

									{downloadSpeed && isDownloading && (
										<>
											<span>•</span>
											<span>{downloadSpeed}</span>
										</>
									)}
								</div>
							</div>

							{/* Action Button */}
							<button
								onClick={() => setIsCardCollapsed(false)}
								className="
									flex
									items-center
									gap-1
									px-3
									py-1.5
									rounded-lg
									bg-primary-600
									text-white
									text-xs
									font-semibold
									hover:bg-primary-700
									transition
									shadow-sm
									shrink-0
								"
							>
								<Download size={14} />
								Show Full
							</button>
						</div>

						{/* Progress Bar */}
						{isDownloading && (
							<div className="px-4 pb-3">
								<div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
									<div
										className="
											h-full
											bg-primary-500
											transition-all
											duration-300
										"
										style={{
											width: `${downloadProgress}%`,
										}}
									/>
								</div>

								<div className="flex justify-between text-xs text-slate-500 mt-1">
									<span>{downloadProgress}%</span>

									{downloadEta && (
										<span>{downloadEta}</span>
									)}
								</div>
							</div>
						)}
					</motion.div>
				)}
			</motion.div>
		</div>
	);
};

export default DownloadCardContainer;