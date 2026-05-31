import React, { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { motion } from "framer-motion";
import { Button } from "../components/ui/Button";
import {
	Trash,
	Download,
	Share2,
	RefreshCcw,
	File as FileIcon,
	FileArchive,
	FileImage,
	FileText,
} from "lucide-react";
import {
	clearRecentUploads,
	deleteBulk,
	deleteUploads,
	deleteUploadUnique,
	deleteUploadUniqueBulk,
	removeFileById,
	replaceUploadedFile,
	setShareFile,
} from "../store-slice/upload-slice";
import { useAuth } from "../contexts/AuthContext";
import { CLIENT_URL } from "../config";
import { useUploading } from "../contexts/UploadingContext";
import { formatBytes } from "../utils/fileUtils";
import { useNavigate } from "react-router-dom";
import SEOManager from "../hooks/SEOManager";
import { useData } from "../contexts/DataContext";
import { useExpirationCountdown } from "../hooks/useExpirationCountdown";
import { isBrowser } from "../utils/browser";
import { useToast } from "../hooks/use-toast";
import logger from "../utils/logger.utils";
import { getAutoIcon } from "../utils/getAutoIcon";
const MAX_SELECTED_FILES = 5; // Limit for maximum selectable files for bulk actions


export const RecentUploadsPage = () => {
	const dispatch = useDispatch();
	const{
		toast
	} = useToast();
	const { user } = useAuth();
	const { seoSettings } = useData();
	const navigate = useNavigate();
	const { RecentUploads, fetchRecentFiles } = useUploading();

	const [selectedFiles, setSelectedFiles] = useState([]);
	const [timer, setTimer] = useState(5);
	const [replaceTargetId, setReplaceTargetId] = useState(null);
	const replaceInputRef = useRef(null);
	const isPremiumUser = useMemo(() => {
		if (!user) return false;
		if (user.role === 'admin' || user.role === 'superadmin') return true;
		return Boolean(user.hasActiveSubscription);
	}, [user]);

	useEffect(() => {
		fetchRecentFiles();
	}, [user]);

	useEffect(() => {
		if (!RecentUploads?.length) {
			const interval = setInterval(() => {
				setTimer((prev) => {
					if (prev <= 1) {
						clearInterval(interval);
						navigate(-1);
					}
					return prev - 1;
				});
			}, 1000);

			return () => clearInterval(interval);
		}
	}, [RecentUploads, navigate, dispatch]);

	const handleSelectFile = useCallback((id) => {
		if (!id) return;
		const isSelected = selectedFiles.includes(id);
		if (isSelected) {
			setSelectedFiles((prev) => prev.filter((fid) => fid !== id));
			return;
		}
		if (selectedFiles.length >= MAX_SELECTED_FILES) {
			toast({
				title: "Selection Limit Reached",
				description: `You can only select up to ${MAX_SELECTED_FILES} files at a time.`,
				variant: "warning",
			});
			return;
		}
		setSelectedFiles((prev) => [...prev, id]);
	}, [selectedFiles, toast]);

	const handleDeleteFiles = useCallback(() => {
		if (!selectedFiles.length) return;
		const isBulk = selectedFiles.length > 1;

		if (user) {
			dispatch(isBulk ? deleteBulk(selectedFiles) : deleteUploads(selectedFiles[0]));
		} else {
			dispatch(
				isBulk
					? deleteUploadUniqueBulk(selectedFiles)
					: deleteUploadUnique(selectedFiles[0])
			);
		}

		setSelectedFiles([]);
	}, [dispatch, selectedFiles, user, toast]);

	const handleShare = useCallback(
		(fileId) => {
			if (!isBrowser) return;
			dispatch(setShareFile(fileId));
			window.open(`${CLIENT_URL}/share/${fileId}`, "_blank");
		},
		[dispatch]
	);

	const handleDownload = useCallback((file) => {
		if (!isBrowser) return;
		window.open(`${CLIENT_URL}/download/${file.fileId}`, "_blank");
	}, []);

	const handleOpenReplacePicker = useCallback((fileId, e) => {
		e?.stopPropagation?.();
		if (!isPremiumUser) {

			toast({
				title: "Premium Feature",
				description: "Replace File Without Changing Link requires premium subscription.",
				variant: "warning",
			});
			navigate("/pricing#token-packs");
			return;
		}
		setReplaceTargetId(fileId);
		replaceInputRef.current?.click();
	}, [isPremiumUser, toast]);

	const handleReplaceFileChange = useCallback(async (e) => {
		const picked = e.target.files?.[0];
		if (!picked || !replaceTargetId) return;

		try {
			await dispatch(replaceUploadedFile({ id: replaceTargetId, file: picked })).unwrap();
			toast({
				title: "Success",
				description: "File updated without changing the link.",
				variant: "success",
			});
			fetchRecentFiles?.();
		} catch (error) {
			toast({
				title: "Replace Failed",
				description: error?.message || "Unable to replace file",
				variant: "destructive",
			});
		} finally {
			setReplaceTargetId(null);
			e.target.value = '';
		}
	}, [dispatch, fetchRecentFiles, replaceTargetId, toast]);

	const hasFiles = useMemo(() => RecentUploads?.length > 0, [RecentUploads]);

	return (
		<div className="bg-gray-50 dark:bg-gray-900 min-h-screen">
			<div className="max-w-6xl mx-auto py-6 sm:py-10 px-3 sm:px-4">
				<SEOManager
					pageType='download'
					title={seoSettings?.UploadPageSeo?.title || ""}
					description={seoSettings?.UploadPageSeo?.description || ""}
					keywords={seoSettings?.UploadPageSeo?.keywords || ""}
					canonical={
						seoSettings?.UploadPageSeo?.canonical || `${CLIENT_URL}/recent-file`
					}
				/>

				{/* HEADER */}
				<div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-6">
					<header>
						<h3 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">
							Recent Uploads
						</h3>
						<p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mt-1">
							Manage and share your uploaded files.
						</p>
					</header>

					{selectedFiles.length > 0 && (
						<Button
							variant="danger"
							size="sm"
							onClick={handleDeleteFiles}
							className="w-full sm:w-auto text-red-400 hover:text-red-500"
						>
							<Trash className="h-4 w-4 mr-1" />
							Delete ({selectedFiles.length})
						</Button>
					)}
				</div>

				{hasFiles ? (
					<div className="space-y-3">
						<input
							ref={replaceInputRef}
							type="file"
							className="hidden"
							onChange={handleReplaceFileChange}
						/>
						{RecentUploads.map((file) => (
							<FileCard
								key={file.fileId}
								file={file}
								isSelected={selectedFiles.includes(file.fileId)}
								onSelect={handleSelectFile}
								handleShare={handleShare}
								handleDownload={handleDownload}
								handleReplace={handleOpenReplacePicker}
								canReplace={isPremiumUser}
							/>
						))}
					</div>
				) : (
					<div className="py-16 text-center text-gray-500 dark:text-gray-400 text-sm sm:text-base">
						No uploads found.<br />
						<span className="text-primary-600 font-semibold">
							Redirecting in {timer}s...
						</span>
					</div>
				)}
			</div>
		</div>
	);
};

const FileCard = ({
	file,
	onSelect,
	isSelected,
	handleShare,
	handleDownload,
	handleReplace,
	canReplace,
}) => {
	const replacingState = useSelector(
		(state) =>
			state.uploads?.replaceProgressByFileId?.[file?.fileId]
	);

	const replacingProgress = replacingState?.progress ?? 0;
	const replacing = replacingProgress > 0 && replacingProgress < 100;

	// const expirationText = useExpirationCountdown(file?.expiresAt);
	const expirationText = useMemo(() => {
		if (!file?.expiresAt) return "No expiry";

		const diff = new Date(file.expiresAt).getTime() - Date.now();

		if (diff <= 0) return "Expired";

		const minutes = Math.floor(diff / (1000 * 60));
		const hours = Math.floor(minutes / 60);
		const days = Math.floor(hours / 24);

		if (days > 0) return `Expires in ${days} day${days > 1 ? "s" : ""}`;
		if (hours > 0) return `Expires in ${hours} hour${hours > 1 ? "s" : ""}`;
		if (minutes > 0) return `Expires in ${minutes} min`;

		return "Expires soon";
	}, [file?.expiresAt]);
	const isExpired = expirationText === "Expired";

	const isLockedReplace = !canReplace;

	return (
		<div
			className={`
				group relative
				flex flex-col sm:flex-row sm:items-center
				justify-between
				gap-4
				p-4 sm:p-5
				rounded-2xl
				border
				bg-white dark:bg-gray-900
				transition-all
				hover:shadow-md
				cursor-pointer
				${isSelected ? "ring-2 ring-primary-500 border-primary-400" : "border-gray-200 dark:border-gray-800"}
				${isExpired ? "opacity-50 pointer-events-none border-red-400" : ""}
			`}
			onClick={!isExpired ? () => onSelect(file.fileId) : undefined}
		>

			{/* LEFT */}
			<div className="flex items-center gap-3 min-w-0 flex-1">

				{/* ICON */}
				<div className="w-11 h-11 rounded-xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center flex-shrink-0">
					{React.createElement(
						getAutoIcon({name: file?.filename ?? "file", type: file?.mimetype ?? "file", size: 20}) ,
						{ className: "h-5 w-5 text-gray-500" }
					)}
				</div>

				{/* INFO */}
				<div className="min-w-0">
					<div className="flex items-center gap-2">
						<p className="font-medium text-sm sm:text-base truncate text-gray-900 dark:text-white">
							{file.filename}
						</p>

						{isSelected && (
							<span className="text-[10px] px-2 py-0.5 rounded-full bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300">
								Selected
							</span>
						)}
					</div>

					<div className="flex items-center gap-2 text-xs text-gray-500 mt-1 flex-wrap">
						<span>{formatBytes(file.size)}</span>
						<span>•</span>

						<span className={isExpired ? "text-red-500" : "text-emerald-500"}>
							{expirationText}
						</span>
					</div>

					{/* PROGRESS */}
					{replacing && (
						<div className="mt-2 w-40 sm:w-56">
							<div className="h-1.5 bg-gray-200 dark:bg-gray-800 rounded-full overflow-hidden">
								<div
									className="h-full bg-orange-500 transition-all"
									style={{ width: `${replacingProgress}%` }}
								/>
							</div>
						</div>
					)}
				</div>
			</div>

			{/* RIGHT ACTIONS */}
			<div className="flex flex-wrap sm:flex-nowrap items-center gap-2 sm:justify-end w-full sm:w-auto">

				{/* REPLACE */}
				<button
					onClick={(e) => {
						e.stopPropagation();
						handleReplace(file.fileId, e);
					}}
					className={`
						px-3 py-2 rounded-xl text-xs font-medium transition
						border flex items-center gap-1
						w-full sm:w-auto justify-center
						${isLockedReplace
							? "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/20 dark:text-amber-300"
							: "bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700"
						}
					`}
				>
					<RefreshCcw className="w-3.5 h-3.5" />

					{replacing
						? `${replacingProgress}%`
						: isLockedReplace
						? "Upgrade"
						: "Replace"}
				</button>

				{/* SHARE */}
				<button
					onClick={(e) => {
						e.stopPropagation();
						handleShare(file.fileId);
					}}
					className="px-3 py-2 dark:text-white rounded-xl text-xs border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 w-full sm:w-auto"
				>
					Share
				</button>

				{/* DOWNLOAD */}
				<button
					onClick={(e) => {
						e.stopPropagation();
						handleDownload(file);
					}}
					className="px-3 py-2 dark:text-white rounded-xl text-xs border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 w-full sm:w-auto"
				>
					Download
				</button>

				
			</div>
		</div>
	);
};
export default RecentUploadsPage;