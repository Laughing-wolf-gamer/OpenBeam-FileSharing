import { lazy, memo, useRef } from "react";
import { useUnlockCountdown } from "../../hooks/useUnlockCountdown";
import { useExpirationCountdown } from "../../hooks/useExpirationCountdown";
import { Card, CardContent } from "../ui/Card";
import { formatBytes } from "../../config";
import { Button } from "../ui/Button";
import { Check, Crown, Download, Lock, RefreshCcw, Share2, Sparkles } from "lucide-react";
import { useSelector } from "react-redux";
const FilePreview = lazy(()=> import("./FilePreview"));

const GridFileCard = memo(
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
		<Card
			className={`
				relative
				overflow-hidden
				h-full
				flex
				flex-col
				transition-all
				duration-300
				hover:-translate-y-1
				hover:shadow-xl
				border
				${
					isSelected
						? "ring-2 ring-primary-500 ring-offset-2 border-primary-500"
						: "border-gray-200 dark:border-gray-700"
				}
			`}
		>
			<div
				className="
					absolute
					top-0
					left-0
					right-0
					h-[2px]
					bg-gradient-to-r
					from-yellow-400
					via-orange-500
					to-yellow-400
				"
			/>

			{/* PREVIEW */}
			<div className="relative aspect-square overflow-hidden">
				<FilePreview
					file={file}
					getFileIcon={getFileIcon}
					className="w-full h-full"
				/>

				{/* PRO badge */}
				<div className="absolute top-2 right-2">
					<div
						className="
							flex items-center gap-1
							px-2 py-1
							rounded-full
							bg-gradient-to-r
							from-yellow-400
							to-orange-500
							text-white
							text-[10px]
							font-bold
							shadow-lg
						"
					>
						<Crown className="h-3 w-3" />
						PRO
					</div>
				</div>
			</div>

			{/* CONTENT */}
			<CardContent className="p-3 flex flex-col flex-1">

				<div className="flex-1">
					<p className="text-sm font-semibold truncate text-gray-900 dark:text-white">
						{file.filename}
					</p>

					<p className="text-xs text-gray-500">
						{formatBytes(file.size)}
					</p>

					{file?.isLocked && !isUnlocked && (
						<p className="mt-1 text-xs text-yellow-600">
							Unlocks in {unlockCountdown}
						</p>
					)}

					{expirationText && (
						<p className="mt-1 text-xs text-gray-500">
							{expirationText}
						</p>
					)}

					{!canReplace && (
						<div
							className="
								mt-2
								rounded-lg
								border
								border-amber-200
								dark:border-amber-900
								bg-amber-50
								dark:bg-amber-950/20
								px-2
								py-1
							"
						>
							<p className="text-[10px] text-amber-700 dark:text-amber-300">
								🔒 Keep the same link when updating files
							</p>
						</div>
					)}
				</div>

				{/* PREMIUM REPLACE */}
				<input
					ref={inputRef}
					type="file"
					className="hidden"
					onChange={handleReplacePick}
				/>

				<Button
					size="sm"
					className={`
						mt-3
						w-full
						border-0
						text-white
						${
							canReplace
								? `
									bg-gradient-to-r
									from-amber-400
									via-yellow-500
									to-orange-500
									hover:from-amber-500
									hover:via-yellow-600
									hover:to-orange-600
								`
								: `
									bg-gradient-to-r
									from-slate-900
									via-amber-950
									to-yellow-900
								`
						}
					`}
					disabled={replacing}
					onClick={(e) => {
						e.stopPropagation();
						inputRef.current?.click();
					}}
					leftIcon={
						canReplace
							? <Crown className="h-4 w-4" />
							: <Lock className="h-4 w-4" />
					}
				>
					<div className="flex items-center gap-1">
						<span>
							{replacing
								? `${replacingProgress}%`
								: canReplace
									? 'Replace File'
									: 'Unlock Replace'}
						</span>

						<Sparkles className="h-3 w-3" />
					</div>
				</Button>

				{/* PROGRESS */}
				{replacing && (
					<div className="mt-2 h-1.5 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
						<div
							className="
								h-full
								bg-gradient-to-r
								from-yellow-400
								to-orange-500
								transition-all
							"
							style={{
								width: `${replacingProgress}%`
							}}
						/>
					</div>
				)}

				{/* ACTIONS */}
				<div
					data-no-select
					className="grid grid-cols-2 gap-2 mt-3"
					onClick={(e) => e.stopPropagation()}
				>
					<Button
						size="sm"
						variant={isSelected ? "primary" : "outline"}
						onClick={() =>
							toggleFileSelection(file.fileId)
						}
						leftIcon={<Check className="h-3.5 w-3.5" />}
					>
						{isSelected ? "Selected" : "Select"}
					</Button>

					<Button
						size="sm"
						variant="outline"
						leftIcon={<Download className="h-3.5 w-3.5" />}
						onClick={() =>
							window.open(file.shareUrl, "_blank")
						}
					>
						Download
					</Button>

					<Button
						size="sm"
						variant="outline"
						leftIcon={<Share2 className="h-3.5 w-3.5" />}
						onClick={() =>
							window.open(`/share/${file.fileId}`, "_blank")
						}
					>
						Share
					</Button>

					<Button
						size="sm"
						variant="ghost"
						onClick={() => onOpenSettings?.(file)}
					>
						More
					</Button>
				</div>
			</CardContent>
		</Card>
	);
});

export default GridFileCard;