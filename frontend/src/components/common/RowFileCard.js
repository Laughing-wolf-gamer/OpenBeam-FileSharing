import { lazy, memo, useRef } from "react";
import { useUnlockCountdown } from "../../hooks/useUnlockCountdown";
import { useExpirationCountdown } from "../../hooks/useExpirationCountdown";
import {motion} from 'framer-motion';
import { Card, CardContent } from "../ui/Card";
import { formatBytes, getTimeAgo } from "../../config";
import { Button } from "../ui/Button";
import { Check, Download, Lock, RefreshCcw, Share2 } from "lucide-react";
import { useSelector } from "react-redux";
const FilePreview = lazy(()=> import("./FilePreview"));
const RowFileCard = memo(
({
	file,
	index,
	getFileIcon,
	selectedFiles,
	toggleFileSelection,
	onOpenSettings,
	onReplace,
	canReplace,
}) => {
	const inputRef = useRef(null);
	const replacingState = useSelector((state) => state.uploads?.replaceProgressByFileId?.[file?.fileId]);
	const replacingProgress = replacingState?.progress ?? 0;
	const replacing = replacingProgress > 0 && replacingProgress < 100;
	const { isUnlocked, unlockCountdown } =
		useUnlockCountdown(file?.unlockTime);

	const expirationText =
		useExpirationCountdown(file?.expiresAt);

	const isSelected =
		selectedFiles.includes(file.fileId);

	const handleReplacePick = (e) => {
		e.stopPropagation();
		const picked = e.target.files?.[0];
		if (picked && onReplace) {
			onReplace(file.fileId, picked);
		}
		e.target.value = '';
	};

	return (
		<motion.div
			initial={{ opacity: 0, x: -20 }}
			animate={{ opacity: 1, x: 0 }}
			transition={{
				duration: 0.2,
				delay: index * 0.03,
			}}
			onClick={() => onOpenSettings?.(file)}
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
				<Button
					variant={isSelected ? 'primary' : 'ghost'}
					size="sm"
					onClick={(e) => {
						e.stopPropagation();
						toggleFileSelection(file.fileId);
					}}
					leftIcon={<Check className="h-4 w-4" />}
				>
					{isSelected ? 'Selected' : 'Select'}
				</Button>
				<input
					ref={inputRef}
					type="file"
					className="hidden"
					onChange={handleReplacePick}
				/>

				<Button
					variant="ghost"
					size="sm"
					disabled={!canReplace || replacing}
					onClick={(e) => {
						e.stopPropagation();
						inputRef.current?.click();
					}}
					leftIcon={
						<RefreshCcw className="h-4 w-4" />
					}
				>
					{replacing ? `Replacing ${replacingProgress}%` : 'Replace'}
				</Button>

				<motion.a
					href={file.shareUrl}
					target="_blank"
					onClick={(e) => e.stopPropagation()}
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
					onClick={(e) => e.stopPropagation()}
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
				{replacing && (
					<div className="w-full">
						<div className="h-2 w-full rounded bg-gray-300 dark:bg-gray-700 overflow-hidden">
							<div
								className="h-full bg-orange-500 transition-all duration-200"
								style={{ width: `${replacingProgress}%` }}
							/>
						</div>
					</div>
				)}

			</div>
		</motion.div>
	);
});
export default RowFileCard;