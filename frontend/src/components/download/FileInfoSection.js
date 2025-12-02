import React from "react";
import { Button } from "../ui/Button";
import { ProgressBar } from "../ui/ProgressBar";
import { File, Download, Clock } from "lucide-react";
import { formatBytes } from "../../utils/fileUtils";

const FileInfoSection = ({
	share,
	formatHtmlWithImageResize,
	downloadProgress,
	unlockTime,
	unlockCountdown,
	downloadInChunk,
	expirationText,
}) => (
	<div>
		{share.note && (
		<div className="mb-4 bg-gray-100 dark:bg-gray-800 rounded-md p-3 text-sm text-gray-800 dark:text-gray-200">
			<div className="mb-4" dangerouslySetInnerHTML={{ __html: formatHtmlWithImageResize(share.note) }} />
		</div>
		)}
		<div className="flex items-center mb-4">
			<div className="h-10 w-10 bg-gray-100 dark:bg-gray-800 rounded flex items-center justify-center">
				<File className="h-5 w-5 text-gray-600 dark:text-gray-400" />
			</div>
			<div className="ml-3">
				<p className="text-sm font-medium text-gray-900 dark:text-white">
					{share.filename}
				</p>
				<p className="text-xs text-gray-500 dark:text-gray-400">{formatBytes(share.size)}</p>
			</div>
		</div>
		<Button
			fullWidth
			disabled={(unlockTime && unlockCountdown !== 'Unlocked!') || (downloadProgress > 0 && downloadProgress < 100)}
			onClick={downloadInChunk}
			leftIcon={<Download className="h-5 w-5" />}
		>
		{downloadProgress > 0 && downloadProgress < 100
			? `Downloading... ${downloadProgress}%`
			: share.isLocked && unlockTime && unlockCountdown !== 'Unlocked!'
			? `File is locked. Available in ${unlockCountdown}`
			: 'Download File'}
		</Button>
		{downloadProgress > 0 && downloadProgress < 100 && (
			<ProgressBar className="mt-4" value={downloadProgress} />
		)}
		<div className="mt-4 flex justify-center text-sm text-gray-500 dark:text-gray-400">
			<Clock className="h-4 w-4 mr-1" /> {expirationText}
		</div>
	</div>
);

export default FileInfoSection;