import { useEffect, useState, useCallback, useMemo, useRef } from "react";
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
const MAX_SELECTED_FILES = 5; // Limit for maximum selectable files for bulk actions
const getFileIcon = (filename) => {
	if (!filename) return <FileIcon className="h-7 w-7 sm:h-8 sm:w-8 text-gray-400" />;
	const ext = filename.split(".").pop().toLowerCase();

	if (["png", "jpg", "jpeg", "gif"].includes(ext))
		return <FileImage className="h-7 w-7 sm:h-8 sm:w-8 text-blue-400" />;

	if (["zip", "rar", "7z"].includes(ext))
		return <FileArchive className="h-7 w-7 sm:h-8 sm:w-8 text-yellow-500" />;

	if (["txt", "md", "pdf", "docx"].includes(ext))
		return <FileText className="h-7 w-7 sm:h-8 sm:w-8 text-green-500" />;

	return <FileIcon className="h-7 w-7 sm:h-8 sm:w-8 text-gray-400" />;
};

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
	const dispatch = useDispatch();
	const replacingState = useSelector((state) => state.uploads?.replaceProgressByFileId?.[file?.fileId]);
	const replacingProgress = replacingState?.progress ?? 0;
	const replacing = replacingProgress > 0 && replacingProgress < 100;
	const expirationText = useExpirationCountdown(file?.expiresAt);

	const isExpired = expirationText === "Expired";

	return (
		<div
			className={`flex flex-col sm:flex-row justify-between gap-3 p-3 sm:p-4 rounded-lg border bg-white dark:bg-gray-900 cursor-pointer
			${isSelected ? "border-primary-500 ring-2 ring-primary-400" : ""}
			${isExpired ? "opacity-50 pointer-events-none border-red-500" : "hover:bg-gray-50 dark:hover:bg-gray-800"}`}
			onClick={!isExpired ? () => onSelect(file.fileId) : undefined}
		>
			<div className="flex items-center gap-3 min-w-0 flex-1">
				{getFileIcon(file.filename)}

				<div className="min-w-0">
					<h4 className="text-sm sm:text-base font-semibold truncate max-w-[160px] sm:max-w-[280px] md:max-w-[400px] text-gray-900 dark:text-white">
						{file.filename}
					</h4>

					<p className="text-xs sm:text-sm text-gray-500">
						{formatBytes(file.size)}
					</p>

					<p
						className={`text-xs font-medium mt-1 ${
							isExpired ? "text-red-600" : "text-primary-600"
						}`}
					>
						{expirationText}
					</p>
				</div>
			</div>

			{/* ACTIONS */}
			<div className="flex gap-2 w-full sm:w-auto flex-wrap sm:flex-nowrap">
				<Button
					size="sm"
					variant="outline"
					className="w-full sm:w-auto"
					disabled={isExpired || !canReplace || replacing}
					onClick={(e) => {
						e.stopPropagation();
						handleReplace(file.fileId, e);
					}}
				>
					<RefreshCcw className="h-4 w-4 mr-1" />
					{replacing ? `Replacing ${replacingProgress}%` : 'Replace'}
				</Button>
				<Button
					size="sm"
					variant="outline"
					className="w-full sm:w-auto"
					disabled={isExpired}
					onClick={(e) => {
						e.stopPropagation();
						handleShare(file.fileId);
					}}
				>
					<Share2 className="h-4 w-4 mr-1" />
					Share
				</Button>

				<Button
					size="sm"
					variant="outline"
					className="w-full sm:w-auto"
					disabled={isExpired}
					onClick={(e) => {
						e.stopPropagation();
						handleDownload(file);
					}}
				>
					<Download className="h-4 w-4 mr-1" />
					Download
				</Button>
				{replacing && (
					<div className="w-full sm:basis-full">
						<div className="h-2 w-full rounded bg-gray-300 dark:bg-gray-700 overflow-hidden">
							<div
								className="h-full bg-orange-500 transition-all duration-200"
								style={{ width: `${replacingProgress}%` }}
							/>
						</div>
					</div>
				)}
			</div>
		</div>
	);
};

export default RecentUploadsPage;