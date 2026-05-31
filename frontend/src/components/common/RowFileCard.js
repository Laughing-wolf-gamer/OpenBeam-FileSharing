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
    <div
        onClick={() => onOpenSettings?.(file)}
        className={`
            relative
            overflow-hidden
            p-3
            rounded-xl
            border
            bg-white
            dark:bg-gray-800
            flex
            flex-col
            lg:flex-row
            lg:items-center
            gap-3
            cursor-pointer
            transition-all
            duration-300
            hover:shadow-lg
            hover:-translate-y-[1px]
            ${
                isSelected
                    ? "border-primary-500 ring-2 ring-primary-500/20"
                    : "border-gray-200 dark:border-gray-700"
            }
        `}
    >
        {/* Premium Accent */}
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

        <input
            ref={inputRef}
            type="file"
            className="hidden"
            onChange={handleReplacePick}
        />

        {/* Preview */}
        <div className="relative h-14 w-14 flex-shrink-0">
            <FilePreview
                file={file}
                getFileIcon={getFileIcon}
                className="h-14 w-14 rounded-xl object-cover"
            />

            {canReplace && (
                <div
                    className="
                        absolute
                        -top-1
                        -right-1
                        flex
                        items-center
                        justify-center
                        h-5
                        w-5
                        rounded-full
                        bg-gradient-to-r
                        from-yellow-400
                        to-orange-500
                        text-white
                        shadow-md
                    "
                >
                    👑
                </div>
            )}
        </div>

        {/* File Info */}
        <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
                <p className="text-sm font-semibold truncate text-gray-900 dark:text-white">
                    {file.filename}
                </p>

                {canReplace && (
                    <span
                        className="
                            px-1.5
                            py-0.5
                            rounded-full
                            text-[9px]
                            font-bold
                            bg-gradient-to-r
                            from-yellow-400
                            to-orange-500
                            text-white
                        "
                    >
                        PRO
                    </span>
                )}
            </div>

            <p className="text-xs text-gray-500">
                {formatBytes(file.size)} • Uploaded {getTimeAgo(file.createdAt)}
            </p>

            {file?.isLocked && !isUnlocked && (
                <p className="mt-1 text-xs text-yellow-600 flex items-center gap-1">
                    <Lock className="h-3 w-3" />
                    Unlocks in {unlockCountdown}
                </p>
            )}

            {expirationText && (
                <p className="mt-1 text-xs text-gray-500">
                    ⏳ {expirationText}
                </p>
            )}

            {!canReplace && (
                <div
                    className="
                        mt-2
                        inline-flex
                        items-center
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
                    <span className="text-[10px] text-amber-700 dark:text-amber-300">
                        🔒 Keep the same share link when updating files
                    </span>
                </div>
            )}
        </div>

        {/* Actions */}
        <div
            className="
                flex
                flex-wrap
                gap-2
                lg:justify-end
            "
            onClick={(e) => e.stopPropagation()}
        >
            <Button
                variant={isSelected ? "primary" : "outline"}
                size="sm"
                onClick={(e) => {
                    e.stopPropagation();
                    toggleFileSelection(file.fileId);
                }}
                leftIcon={<Check className="h-3.5 w-3.5" />}
            >
                {isSelected ? "Selected" : "Select"}
            </Button>

            <Button
                size="sm"
                disabled={replacing}
                onClick={(e) => {
                    e.stopPropagation();
                    inputRef.current?.click();
                }}
                className={`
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
                leftIcon={
                    canReplace ? (
                        <RefreshCcw className="h-3.5 w-3.5" />
                    ) : (
                        <Lock className="h-3.5 w-3.5" />
                    )
                }
            >
                {replacing
                    ? `${replacingProgress}%`
                    : canReplace
                        ? "Replace"
                        : "Unlock"}
            </Button>

            <motion.a
                href={file.shareUrl}
                target="_blank"
                onClick={(e) => e.stopPropagation()}
            >
                <Button
                    size="sm"
                    variant="outline"
                    leftIcon={<Download className="h-3.5 w-3.5" />}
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
                    size="sm"
                    variant="outline"
                    leftIcon={<Share2 className="h-3.5 w-3.5" />}
                >
                    Share
                </Button>
            </motion.a>
        </div>

        {/* Progress */}
        {replacing && (
            <div className="w-full">
                <div className="h-1.5 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
                    <div
                        className="
                            h-full
                            bg-gradient-to-r
                            from-yellow-400
                            to-orange-500
                            transition-all
                            duration-300
                        "
                        style={{
                            width: `${replacingProgress}%`,
                        }}
                    />
                </div>
            </div>
        )}
    </div>
);
});
export default RowFileCard;