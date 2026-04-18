import { lazy, memo } from "react";
import { useUnlockCountdown } from "../../hooks/useUnlockCountdown";
import { useExpirationCountdown } from "../../hooks/useExpirationCountdown";
import {motion} from 'framer-motion';
import { Card, CardContent } from "../ui/Card";
import { formatBytes } from "../../config";
import { Button } from "../ui/Button";
import { Download, Share2 } from "lucide-react";
const FilePreview = lazy(()=> import("./FilePreview"));

const GridFileCard = memo(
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
			initial={{ opacity: 0, scale: 0.95 }}
			animate={{ opacity: 1, scale: 1 }}
			transition={{
				duration: 0.2,
				delay: index * 0.03,
			}}
			onClick={() =>
				toggleFileSelection(file.fileId)
			}
			className="w-full"
		>
			<Card
				className={`
				relative
				cursor-pointer
				transition-all
				hover:shadow-lg
				h-full
				flex
				flex-col
				
				${
					isSelected
						? "ring-2 ring-primary-500 ring-offset-2"
						: ""
				}
				`}
			>
				{/* Preview */}

				<div className="relative aspect-square overflow-hidden rounded-t-lg">
					{
						file && (
							<FilePreview
								file={file}
								getFileIcon={getFileIcon}
								className="w-full h-full"
							/>
						)
					}

				</div>

				{/* Content */}

				<CardContent className="p-3 flex flex-col flex-1">

					<div className="flex-1 min-w-0">

						<p className="text-sm font-medium truncate text-gray-900 dark:text-white">

							{file.filename}

						</p>

						<p className="text-xs text-gray-500">

							{formatBytes(file.size)}

						</p>

						{file?.isLocked &&
							!isUnlocked && (
								<p className="mt-1 text-xs text-yellow-600">

									Unlocks in: {unlockCountdown}

								</p>
							)}

						{expirationText && (
							<p className="mt-1 text-xs text-gray-600">

								{expirationText}

							</p>
						)}

					</div>

					{/* Actions */}

					<div
						data-no-select
						className="
						grid
						grid-cols-2
						gap-2
						mt-3
						"
					>
						<motion.a
							href={file.shareUrl}
							target="_blank"
						>
							<Button
								size="sm"
								className="w-full"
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
								size="sm"
								className="w-full"
								leftIcon={
									<Share2 className="h-4 w-4" />
								}
							>
								Share
							</Button>
						</motion.a>
					</div>

				</CardContent>
			</Card>
		</motion.div>
	);
});

export default GridFileCard;