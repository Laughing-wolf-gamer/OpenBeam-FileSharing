import { useEffect, useState, useCallback } from "react";
import { useDispatch } from "react-redux";
import { motion } from "framer-motion";
import { Button } from "../components/ui/Button";
import {
  Trash,
  Download,
  Share2,
  File as FileIcon,
  FileArchive,
  FileImage,
  FileText,
} from "lucide-react";
import {
  deleteBulk,
  deleteUploads,
  deleteUploadUnique,
  deleteUploadUniqueBulk,
  setShareFile,
} from "../store-slice/upload-slice";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastingContext";
import { CLIENT_URL } from "../config";
import { useUploading } from "../contexts/UploadingContext";
import { formatBytes } from "../utils/fileUtils";
import logger from "../utils/logger.utils";
import { useLocation, useNavigate } from "react-router-dom";
import SEOManager from "../hooks/SEOManager";
import { useData } from "../contexts/DataContext";

// ✅ Import SeoManager

const getFileIcon = (filename) => {
  if (!filename) return <FileIcon className="h-8 w-8 text-gray-400" />;
  const ext = filename.split(".").pop().toLowerCase();
  if (["png", "jpg", "jpeg", "gif"].includes(ext))
    return <FileImage className="h-8 w-8 text-blue-400" />;
  if (["zip", "rar", "7z"].includes(ext))
    return <FileArchive className="h-8 w-8 text-yellow-500" />;
  if (["txt", "md", "pdf", "docx"].includes(ext))
    return <FileText className="h-8 w-8 text-green-500" />;
  return <FileIcon className="h-8 w-8 text-gray-400" />;
};

export const RecentUploadsPage = () => {
	const dispatch = useDispatch();
	const { user } = useAuth();
	const {
		seoSettings
	} = useData();
	const navigate = useNavigate();
	const { RecentUploads, fetchRecentFiles } = useUploading();
	const [selectedFiles, setSelectedFiles] = useState([]);
	const [timer, setTimer] = useState(5);

	useEffect(() => {
		fetchRecentFiles();
	}, []);

	useEffect(() => {
		if (RecentUploads?.length === 0) {
			setTimer(5);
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
	}, [RecentUploads, navigate]);

	const handleSelectFile = (id) => {
		setSelectedFiles((prev) =>
			prev.includes(id) ? prev.filter((fid) => fid !== id) : [...prev, id]
		);
	};

	const handleDeleteFiles = useCallback(() => {
		if (selectedFiles.length === 0) return;
		if (user) {
			if (selectedFiles.length > 1) {
				dispatch(deleteBulk(selectedFiles));
			} else {
				dispatch(deleteUploads(selectedFiles[0]));
			}
		}else{
			if(selectedFiles.length > 1){
				dispatch(deleteUploadUniqueBulk(selectedFiles))
			}else{
				dispatch(deleteUploadUnique(selectedFiles[0]))
			}
		}
		setSelectedFiles([]);
	}, [dispatch, selectedFiles, user]);

	const handleShare = useCallback(
		(fileId) => {
			const shareUrl = `${CLIENT_URL}/share/${fileId}`;
			dispatch(setShareFile(fileId));
			window.open(shareUrl, "_blank");
		},
		[dispatch]
	);

	const handleDownload = useCallback((file) => {
		window.open(file.fileUrl, "_blank");
	}, []);

	return (
		<div className="bg-gray-50 dark:bg-gray-900 min-h-screen">
			<div className="max-w-6xl mx-auto py-10 px-4">
				<SEOManager
					title={seoSettings?.UploadPageSeo?.title || ""}
					description={seoSettings?.UploadPageSeo?.description || ""}
					keywords={seoSettings?.UploadPageSeo?.keywords || ""}
					canonical={seoSettings?.UploadPageSeo?.canonical || `${CLIENT_URL}/recent-file`}
				/>
				<div className="flex justify-between items-center mb-6">
					<header className="mb-8">
						<h1 className="text-3xl font-extrabold tracking-tight text-gray-900 dark:text-white">
							Recent Uploads
						</h1>
						<h4 className="mt-2 text-sm text-gray-600 dark:text-gray-400">
							Manage your uploaded files and share them with ease.
						</h4>
					</header>
					{selectedFiles.length > 0 && (
						<Button
							variant="danger"
							size="sm"
							onClick={handleDeleteFiles}
							className="rounded-lg"
						>
							<Trash className="h-4 w-4 mr-1" />
							Delete Selected
						</Button>
					)}
				</div>

				{RecentUploads?.length > 0 ? (
					<div className="space-y-3">
						{RecentUploads.map((file, index) => (
							<FileCard
								key={file._id || index}
								file={file}
								onSelect={handleSelectFile}
								isSelected={selectedFiles.includes(file.fileId)}
								handleShare={handleShare}
								handleDownload={handleDownload}
							/>
						))}
					</div>
				) : (
					<div className="py-16 text-center text-gray-500 dark:text-gray-400">
						No Recent Uploads found.<br />
						<span className="font-semibold text-primary-600">Redirecting in {timer} seconds...</span>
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
}) => {
	const [expirationText, setExpirationText] = useState("");

	useEffect(() => {
		if (!file?.expiresAt) return;

		const updateCountdown = () => {
			const now = new Date();
			const expiry = new Date(file.expiresAt);
			const diffMs = expiry - now;

			if (diffMs <= 0) {
				setExpirationText("Expired");
				return;
			}

			const totalSeconds = Math.floor(diffMs / 1000);
			const days = Math.floor(totalSeconds / (60 * 60 * 24));
			const hours = Math.floor((totalSeconds % (60 * 60 * 24)) / (60 * 60));
			const minutes = Math.floor((totalSeconds % (60 * 60)) / 60);
			const seconds = totalSeconds % 60;

			let text = "Expires in ";
			if (days > 0) text += `${days} day${days > 1 ? "s" : ""} `;
			if (hours > 0 || days > 0)
				text += `${hours} hour${hours !== 1 ? "s" : ""} `;
			if (minutes > 0 || hours > 0 || days > 0)
				text += `${minutes} minute${minutes !== 1 ? "s" : ""} `;
			text += `${seconds} second${seconds !== 1 ? "s" : ""}`;

			setExpirationText(text.trim());
		};

		updateCountdown();
		const interval = setInterval(updateCountdown, 1000);

		return () => clearInterval(interval);
	}, [file?.expiresAt]);

	return (
		<motion.div
			key={file._id}
			initial={{ opacity: 0, y: 30 }}
			animate={{ opacity: 1, y: 0 }}
			whileHover={{
				scale: 1.02,
				y: -4,
				boxShadow: "0px 6px 16px rgba(0,0,0,0.12)",
			}}
			whileTap={{ scale: 0.98 }}
			transition={{ duration: 0.2, ease: "easeOut" }}
			className={`flex flex-col md:flex-row md:items-center md:justify-between gap-3 p-4 rounded-lg shadow-sm border bg-white dark:bg-gray-900 cursor-pointer min-w-0
				${isSelected ? "ring-2 ring-primary-500" : ""}
				${
				expirationText === "Expired"
					? "border-red-500 ring-2 ring-red-500 opacity-60 pointer-events-none"
					: "hover:bg-gray-50 dark:hover:bg-gray-800"
				}`}
			{...(expirationText === "Expired"
				? { onClick: undefined }
				: { onClick: () => onSelect(file.fileId) })}
			>
			{/* Left side: icon + file info */}
			<div className="flex items-center gap-3 flex-1">
				<div className="flex items-center gap-3 min-w-0">
					{getFileIcon(file.filename)}
					<div className="min-w-0">
						<h4 className="text-sm text-gray-700 dark:text-gray-50 font-semibold truncate md:max-w-[250px] max-w-[160px]">
							{file.filename}
						</h4>
						<span className="text-xs text-gray-500 dark:text-gray-200/80">{formatBytes(file.size)}</span>
						<h3
							className={`text-xs font-bold mt-1 ${
								expirationText === "Expired"
								? "text-red-600"
								: "text-primary-700 dark:text-primary-400"
							}`}
						>
							{expirationText}
						</h3>
					</div>
				</div>
			</div>

			{/* Right side: actions */}
			<div className="flex gap-2 flex-wrap md:flex-nowrap">
				<Button
				variant="outline"
				size="sm"
				disabled={expirationText === "Expired"}
				className={`rounded-lg w-full md:w-auto ${
					expirationText === "Expired"
					? "border-red-500 text-red-600 cursor-not-allowed"
					: ""
				}`}
				onClick={
					expirationText === "Expired"
					? undefined
					: (e) => {
						e.stopPropagation();
						handleShare(file.fileId);
					}
				}
				>
				<Share2 className="h-4 w-4 mr-1" /> Share
				</Button>
				<Button
					variant="outline"
					size="sm"
					disabled={expirationText === "Expired"}
					className={`rounded-lg w-full md:w-auto ${
						expirationText === "Expired"
						? "border-red-500 text-red-600 cursor-not-allowed"
						: ""
					}`}
					onClick={
						expirationText === "Expired"
						? undefined
						: (e) => {
							e.stopPropagation();
							handleDownload(file);
						}
					}
				>
					<Download className="h-4 w-4 mr-1" /> Download
				</Button>
			</div>
		</motion.div>
	);
};

export default RecentUploadsPage;
