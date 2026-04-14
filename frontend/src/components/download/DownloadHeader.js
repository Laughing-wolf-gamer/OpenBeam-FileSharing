import React, { memo } from "react";
import logger from "../../utils/logger.utils";

function formatSpeed(speed) {
	if (!speed || isNaN(Number(speed))) return null;
	const n = Number(speed);
	if (n >= 1) return n.toFixed(2) + ' MB/s';
	if (n > 0) return (n * 1024).toFixed(0) + ' KB/s';
	return null;
}

const DownloadHeader = memo(({ 
	isUnlocked, 
	downloadSpeed,
	downloadEta, 
}) => {
	const speedLabel = formatSpeed(downloadSpeed);
	logger.debug("DownloadHeader render", { isUnlocked, downloadSpeed, downloadEta, speedLabel });
	return (
		<>
			<div className="w-full max-w-3xl mx-auto px-4 sm:px-6">
				<h3 className="text-xl sm:text-2xl md:text-3xl font-semibold text-gray-900 dark:text-white text-center sm:text-left leading-tight">
					{isUnlocked ? 'Download Your File' : 'Protected File Access'}
				</h3>
				<p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 mt-2 mb-4 sm:mb-6 text-center sm:text-left">
					{isUnlocked 
						? 'Ready to download' 
						: 'Enter the password to access your file'}
				</p>

				{/* Horizontal Info Bar */}
				{isUnlocked && speedLabel && downloadEta && (
					<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-4 bg-gray-100 dark:bg-gray-800 rounded-xl px-4 py-3 shadow-sm">
						
						{speedLabel && (
							<p className="text-xs sm:text-sm md:text-base text-gray-700 dark:text-gray-300 text-center sm:text-left">
								<span className="font-medium text-gray-900 dark:text-white">
									Speed:
								</span>{' '}
								{speedLabel}
							</p>
						)}

						{downloadEta && (
							<p className="text-xs sm:text-sm md:text-base text-gray-700 dark:text-gray-300 text-center sm:text-right">
								<span className="font-medium text-gray-900 dark:text-white">
									ETA:
								</span>{' '}
								{downloadEta}
							</p>
						)}

					</div>
				)}

			</div>
		</>
	);
});

export default DownloadHeader;