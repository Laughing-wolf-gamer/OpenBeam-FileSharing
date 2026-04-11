import React from "react";

const DownloadHeader = ({ isUnlocked,downloadSpeed,downloadEta }) => (
	<>
		<h1 className="text-2xl font-semibold text-gray-900 dark:text-white text-center">
			{isUnlocked ? 'Download Your File' : 'Protected File Access'}
		</h1>
		<p className="text-center text-gray-600 dark:text-gray-400 mt-2 mb-6">
			{isUnlocked ? 'Ready to download' : 'Enter the password to access your file'}
		</p>
		{isUnlocked && downloadSpeed && (
			<p className="text-center text-gray-600 dark:text-gray-400 mt-2 mb-6">
				Download speed: {downloadSpeed} MB/s
			</p>
		)}
		{isUnlocked && downloadEta && (
			<p className="text-center text-gray-600 dark:text-gray-400 mt-2 mb-6">
				Estimated time remaining: {downloadEta}
			</p>
		)}
	</>
);

export default DownloadHeader;