import { useMemo } from "react";
import { Button } from "../ui/Button";
import { File, Download } from "lucide-react";
import { formatBytes } from "../../utils/fileUtils";
import { FaClock } from "react-icons/fa";
import { ProgressBar } from "../ui/ProgressBar";
import logger from "../../utils/logger.utils";

const getFileExtension = (name = "") => {
	const parts = name.split(".");
	if (parts.length < 2) return "";
	return parts.pop().toLowerCase();
};

const FileInfoSection = ({
	share,
	formatHtmlWithImageResize,
	downloadProgress,
	unlockTime,
	unlockCountdown,
	downloadInChunk,
	expirationText,
	downloadRequested,
}) => {
	const ext = useMemo(() => getFileExtension(share?.filename), [share?.filename]);
	const hasPreviewUrl = Boolean(share?.fileUrl);

	const previewType = useMemo(() => {
		if (!ext) return null;
		if (["jpg", "jpeg", "png", "gif", "webp", "svg"].includes(ext)) return "image";
		if (["mp4", "webm", "ogg", "mov", "mkv"].includes(ext)) return "video";
		if (["mp3", "wav", "ogg", "m4a", "flac"].includes(ext)) return "audio";
		if (ext === "pdf") return "pdf";
		if ([
			"txt",
			"md",
			"js",
			"ts",
			"jsx",
			"tsx",
			"json",
			"css",
			"html",
			"xml",
			"yml",
			"yaml",
		].includes(ext)) return "text";
		return null;
	}, [ext]);

	return (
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
				<div className="ml-3 flex flex-col w-fit">
					<p className="text-sm font-medium text-wrap truncate text-gray-900 dark:text-white">
						{share.filename}
					</p>
					<p className="text-xs text-gray-500 dark:text-gray-400">{formatBytes(share.size)}</p>
				</div>
			</div>

			{/* Preview area */}
			{hasPreviewUrl && previewType && (
				<div className="mb-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-900/60 p-3">
					<p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-2">
						Preview
					</p>

					<div
						className="rounded-md overflow-hidden bg-black/5 dark:bg-black/40 flex items-center justify-center max-h-80"
						onContextMenu={(e) => e.preventDefault()}
					>
						{/* IMAGE */}
						{previewType === "image" && (
							<img
								src={share.fileUrl}
								alt={share.filename}
								className="max-h-80 w-auto object-contain select-none pointer-events-none"
								draggable={false}
							/>
						)}

						{/* VIDEO */}
						{previewType === "video" && (
							<video
								className="w-full max-h-80 pointer-events-none"
								src={share.fileUrl}
								controls={false}
								controlsList="nodownload noplaybackrate"
								disablePictureInPicture
								onContextMenu={(e) => e.preventDefault()}
							/>
						)}

						{/* AUDIO */}
						{previewType === "audio" && (
							<audio
								className="w-full pointer-events-none"
								src={share.fileUrl}
								controls={false}
								controlsList="nodownload"
								onContextMenu={(e) => e.preventDefault()}
							/>
						)}

						{/* PDF */}
						{previewType === "pdf" && (
							<iframe
								title="PDF preview"
								className="w-full h-80 bg-white pointer-events-none"
								src={share.fileUrl}
								sandbox=""
							/>
						)}

						{/* TEXT */}
						{previewType === "text" && (
							<iframe
								title="Text preview"
								className="w-full h-80 bg-slate-900 text-slate-50 pointer-events-none"
								src={share.fileUrl}
								sandbox=""
							/>
						)}
					</div>

					<p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
						Preview is view-only.
					</p>
				</div>
			)}
			{typeof downloadProgress === 'number' && downloadProgress > 0 && (
				<ProgressBar value={downloadProgress} />
			)}

			<Button
				fullWidth
				disabled={downloadRequested || (unlockTime && unlockCountdown !== 'Unlocked!') || (downloadProgress > 0 && downloadProgress < 100)}
				onClick={()=> expirationText === 'Expired' ? window.location.reload() : downloadInChunk?.()}
				leftIcon={<Download className="h-5 w-5" />}
				className={"my-3"}
			>
				{downloadProgress > 0 && downloadProgress < 100
				? `Downloading... ${downloadProgress}%`
				: share.isLocked && unlockTime && unlockCountdown !== 'Unlocked!'
				? `File is locked. Available in ${unlockCountdown}`
				: 'Download File'}
			</Button>
			<div className="mt-4 flex items-center justify-center text-sm text-gray-500 dark:text-gray-400">
				<FaClock className="h-4 w-4 mr-1" /> {expirationText}
			</div>
		</div>
	);
};

export default FileInfoSection;