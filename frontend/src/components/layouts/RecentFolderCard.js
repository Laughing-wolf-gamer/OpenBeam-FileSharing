import { Eye, FolderOpen, RefreshCcw, Trash } from "lucide-react";
import { useState, useCallback, useMemo, memo } from "react";
import { useDispatch } from "react-redux";
import { useAuth } from "../../contexts/AuthContext";
import {
	removeFolder,
	removeFolderBulkUniqueId,
	removeFoldersBulk,
	removeFolderUniqueId,
} from "../../store-slice/upload-slice";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/Card";
import { Button } from "../ui/Button";
import { motion } from "framer-motion";
import { formatBytes } from "../../utils/fileUtils";
import { useExpirationCountdown } from "../../hooks/useExpirationCountdown";
import { useUnlockCountdown } from "../../hooks/useUnlockCountdown";
import { isBrowser } from "../../utils/browser";
import { useFolderUpload } from "../../contexts/FolderUploadContext";

const FolderCard = memo(
	({ folder, index, toggleFolderSelection, handlePreviewFolder, selectedFolders }) => {
		const { isUnlocked, unlockCountdown } = useUnlockCountdown(folder?.unlockTime);
		const expirationText = useExpirationCountdown(folder?.expiresAt);

		const isSelected = selectedFolders.includes(folder.folderId);

		return (
			<motion.div
				key={folder.folderId}
				initial={{ opacity: 0, y: 10 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.25, delay: index * 0.05 }}
				onClick={() => toggleFolderSelection(folder.folderId)}
				className={`flex items-center gap-4 p-4 rounded-xl border transition cursor-pointer group
				${isSelected
					? "bg-blue-50 dark:bg-blue-900/20 border-blue-400 shadow-sm"
					: "bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"}
				`}
			>
				{/* Thumbnail */}
				<div className="flex-shrink-0 h-12 w-12">
					{folder.thumbnail ? (
						<img
							src={folder.thumbnail}
							alt={folder.name}
							className="h-12 w-12 rounded-lg object-cover shadow-sm"
							loading="lazy"
						/>
					) : (
						<div className="h-12 w-12 rounded-lg bg-gray-100 dark:bg-gray-800 flex items-center justify-center shadow-sm">
							<FolderOpen className="h-6 w-6 text-gray-400" />
						</div>
					)}
				</div>

				{/* Folder Details */}
				<div className="flex-1 min-w-0">
					<p className="text-sm font-semibold text-gray-900 dark:text-white truncate">
						{folder.name}
					</p>
					<p className="text-xs text-gray-500 dark:text-gray-400 truncate">
						{folder?.description || "No description"}
					</p>

					{/* Meta Info */}
					<div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs text-gray-500 dark:text-gray-400">
						<span>{folder.totalFiles} files</span>
						<span>{formatBytes(folder.totalFolderSize)}</span>
						<span>{new Date(folder.createdAt).toLocaleDateString()}</span>
					</div>

					{/* Expiration + Unlock Info */}
					<div className="mt-2 space-x-2">
						{expirationText && (
							<span className="font-semibold text-xs text-red-600 dark:text-red-400">
								Expires: {expirationText}
							</span>
						)}
						{folder?.unlockTime && (
							<span className="font-semibold text-xs text-indigo-600 dark:text-indigo-400">
								Unlocks in: {unlockCountdown}
							</span>
						)}
					</div>
				</div>
				<Button
					variant="outline"
					size="sm"
					className="rounded-lg opacity-80 group-hover:opacity-100 transition"
					onClick={(e) => {
						e.stopPropagation();
						handlePreviewFolder(folder.folderId);
					}}
				>
					<Eye className="h-4 w-4 mr-1" />
					Download and Share
				</Button>
			</motion.div>
		);
	}
);

const RecentFolderCard = () => {
	const{
		isLoading,
		folderTree,
		fetchRecentFolders
	} = useFolderUpload()
	const dispatch = useDispatch();
	const { user } = useAuth();
	const [selectedFolders, setSelectedFolders] = useState([]);

	const toggleFolderSelection = useCallback((folderId) => {
		setSelectedFolders((prev) =>
		prev.includes(folderId)
			? prev.filter((id) => id !== folderId)
			: [...prev, folderId]
		);
	}, []);

	const handlePreviewFolder = useCallback((folderId) => {
		if(isBrowser){
			window.open(`/folder-preview/${folderId}`, "_blank", "noopener,noreferrer");
		}
	}, []);

	const handleDeleteFolders = useCallback(() => {
		if (selectedFolders.length === 0) return;

		const isBulk = selectedFolders.length > 1;

		if (user) {
			dispatch(isBulk ? removeFoldersBulk(selectedFolders) : removeFolder(selectedFolders[0]));
		} else {
			dispatch(isBulk ? removeFolderBulkUniqueId(selectedFolders) : removeFolderUniqueId(selectedFolders[0]));
		}

		setSelectedFolders([]);
	}, [dispatch, selectedFolders, user]);
	const folderCount = useMemo(() => folderTree.length, [folderTree]);
	const hasSelection = useMemo(() => selectedFolders.length > 0, [selectedFolders.length]);

	return (
		<Card className="shadow-md rounded-2xl mt-12 border border-gray-200 dark:border-gray-700 min-w-full md:min-w-[400px]">
			<CardHeader className="flex flex-row items-center justify-between pb-2">
				<CardTitle className="text-base font-semibold">
					Recent Uploads ({folderCount})
				</CardTitle>
				<div
					className="flex flex-col items-center gap-2 group-hover:opacity-100 transition-opacity duration-200"
				>
					<Button
						variant="outline"
						size="xs"
						isLoading={isLoading}
						disabled={isLoading}
						onClick={fetchRecentFolders}
						className={"p-1"}
					>
						{
							isLoading ? (
								<span className="flex items-center gap-2">
									<RefreshCcw className="animate-spin h-4 w-4" />
									Loading...
								</span>
							) : (
								<span className="flex items-center gap-2">
									<RefreshCcw className="h-4 w-4" />
									Refresh
								</span>
							)
						}
					</Button>
					{
						hasSelection && (
							<Button
								variant="destructive"
								size="sm"
								onClick={handleDeleteFolders}
								disabled={!hasSelection}
								className={`transition-all duration-200`}
							>
								<Trash className="h-4 w-4 mr-1" />
								Delete Selected
							</Button>
						)
					}
				</div>
			</CardHeader>

			<CardContent className="overflow-y-auto max-h-[1150px] space-y-3">
				{folderCount > 0 ? (
					<div className="space-y-4">
						{folderTree.map((folder, index) => (
							<FolderCard
								key={folder.folderId || index}
								folder={folder}
								index={index}
								toggleFolderSelection={toggleFolderSelection}
								handlePreviewFolder={handlePreviewFolder}
								selectedFolders={selectedFolders}
							/>
						))}
					</div>
				) : (
					<div className="py-10 text-center text-gray-500 dark:text-gray-400">
						No recent uploads found.
					</div>
				)}
			</CardContent>
		</Card>
	);
};

export default RecentFolderCard;
