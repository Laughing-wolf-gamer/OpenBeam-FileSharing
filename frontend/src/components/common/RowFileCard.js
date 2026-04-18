import { lazy, memo } from "react";
import { useUnlockCountdown } from "../../hooks/useUnlockCountdown";
import { useExpirationCountdown } from "../../hooks/useExpirationCountdown";
import {motion} from 'framer-motion';
import { Card, CardContent } from "../ui/Card";
import { formatBytes, getTimeAgo } from "../../config";
import { Button } from "../ui/Button";
import { Download, Lock, Share2 } from "lucide-react";
const FilePreview = lazy(()=> import("./FilePreview"));
const RowFileCard = memo(
({
	file,
	index,
	getFileIcon,
	selectedFiles,
	toggleFileSelection,
}) => {
	const { isUnlocked, unlockCountdown } =
		useUnlockCountdown(file?.unlockTime);

	const expirationText =
		useExpirationCountdown(file?.expiresAt);

	const isSelected =
		selectedFiles.includes(file.fileId);

	return (
		<motion.div
			initial={{ opacity: 0, x: -20 }}
			animate={{ opacity: 1, x: 0 }}
			transition={{
				duration: 0.2,
				delay: index * 0.03,
			}}
			onClick={() =>
				toggleFileSelection(file.fileId)
			}
			className={`
			p-3
			flex
			flex-col
			sm:flex-row
			sm:items-center
			gap-3
			cursor-pointer
			
			${
				isSelected
					? "bg-primary-50 border-l-4 border-primary-500"
					: "border-l-4 border-transparent"
			}
			`}
		>
			{/* Preview */}

			<div className="h-12 w-12 flex-shrink-0">
				{
					file && (
						<FilePreview
							file={file}
							getFileIcon={getFileIcon}
							className="h-12 w-12 rounded object-cover"
						/>
					)
				}

			</div>

			{/* Info */}

			<div className="flex-1 min-w-0">

				<p className="text-sm font-medium truncate">

					{file.filename}

				</p>

				<p className="text-xs text-gray-500">

					{formatBytes(file.size)} • Uploaded{" "}
					{getTimeAgo(file.createdAt)}

				</p>

				{file?.isLocked &&
					!isUnlocked && (
						<p className="text-xs text-yellow-600">

							<Lock/> Unlocks in: {unlockCountdown}

						</p>
					)}

				{expirationText && (
					<p className="text-xs text-gray-400">

						⏳ {expirationText}

					</p>
				)}

			</div>

			{/* Actions */}

			<div className="flex gap-2 flex-wrap">

				<motion.a
					href={file.shareUrl}
					target="_blank"
				>
					<Button
						variant="ghost"
						size="sm"
						leftIcon={
							<Download className="h-4 w-4" />
						}
					>
						Download
					</Button>
				</motion.a>

				<motion.a
					href={`/share/${file.fileId}`}
					target="_blank"
				>
					<Button
						variant="ghost"
						size="sm"
						leftIcon={
							<Share2 className="h-4 w-4" />
						}
					>
						Share
					</Button>
				</motion.a>

			</div>
		</motion.div>
	);
});
export default RowFileCard;