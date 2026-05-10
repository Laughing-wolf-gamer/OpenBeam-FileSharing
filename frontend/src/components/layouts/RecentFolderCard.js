import { Eye, FolderOpen, RefreshCcw, Trash } from "lucide-react";
import { useState, useCallback, memo } from "react";
import { useDispatch } from "react-redux";
import { useAuth } from "../../contexts/AuthContext";
import {
  removeFolder,
  removeFolderUniqueId,
} from "../../store-slice/upload-slice";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/Card";
import { Button } from "../ui/Button";
import { formatBytes } from "../../utils/fileUtils";
import { useExpirationCountdown } from "../../hooks/useExpirationCountdown";
import { useUnlockCountdown } from "../../hooks/useUnlockCountdown";
import { isBrowser } from "../../utils/browser";
import { useFolderUpload } from "../../contexts/FolderUploadContext";
import { useToast } from "../../hooks/use-toast";

const FolderCard = memo(({ folder, onPreview, handleDeleteFolders }) => {
	const expirationText = useExpirationCountdown(folder?.expiresAt);
	const { unlockCountdown } = useUnlockCountdown(folder?.unlockTime);

	return (
		<div
			className={`flex items-center gap-4 p-4 border rounded-lg cursor-pointer
			bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700
			`}
		>
			<div className="h-12 w-12 flex-shrink-0">
				{folder.thumbnail ? (
					<img
						src={folder.thumbnail}
						alt={folder.name}
						loading="lazy"
						width={48}
						height={48}
						className="h-12 w-12 object-cover rounded"
					/>
				) : (
					<div className="h-12 w-12 flex items-center justify-center bg-gray-100 dark:bg-gray-800 rounded">
						<FolderOpen className="h-5 w-5 text-gray-400" />
					</div>
				)}
			</div>

			<div className="flex-1 min-w-0">
				<p className="text-sm font-medium truncate">{folder.name}</p>
				<p className="text-xs text-gray-500 truncate">
					{folder.description || "No description"}
				</p>

				<div className="text-xs text-gray-500 mt-1 flex gap-3">
					<span>{folder.totalFiles} files</span>
					<span>{formatBytes(folder.totalFolderSize)}</span>
				</div>

				<div className="text-xs mt-1">
					{expirationText && <span className="text-red-500">{expirationText}</span>}
					{folder.unlockTime && (
						<span className="text-indigo-500 ml-2">{unlockCountdown}</span>
					)}
				</div>
			</div>
			<Button
				size="sm"
				onClick={(e) => {
					e.stopPropagation();
					onPreview(folder.folderId);
				}}
			>
				<Eye className="h-4 w-4 mr-1" />
				Open
			</Button>
			<Button
				size="sm"
				variant="destructive"
				onClick={(e) => {
					e.stopPropagation();
					handleDeleteFolders(folder.folderId);
				}}
			>
				<Trash className="h-4 w-4 mr-1" />
				Delete
			</Button>
		</div>
	);
});


const MAX_SELECTED_FILES = 5; // Limit for maximum selectable folders for bulk actions
const RecentFolderCard = () => {
	const { isLoading, folderTree, fetchRecentFolders } = useFolderUpload();
	const dispatch = useDispatch();
	const { user } = useAuth();
	const {toast}  = useToast();



	const handlePreviewFolder = useCallback((folderId) => {
		if (isBrowser) {
			window.open(`/folder-preview/${folderId}`, "_blank", "noopener,noreferrer");
		}
	}, [isBrowser]);

	const handleDeleteFolders = useCallback((folderId) => {
		if (!folderId){
			toast({
				title: "No Folder Selected",
				description: "Please select a folder to delete.",
				variant: "warning"
			});
			return;
		}
		if(!isBrowser){
			toast({
				title: "Action Unavailable",
				description: "Folder deletion can only be performed in a browser environment.",
				variant: "warning"
			});
			return;
		}
		if (window.confirm('Are you sure you want to delete this folder? This action cannot be undone.')) {
			if (user) {
				dispatch(removeFolder(folderId));
			} else {
				dispatch(removeFolderUniqueId(folderId));
			}
		}
	}, [dispatch, user,isBrowser]);


	return (
		<Card className="rounded-xl border">
			<CardHeader className="flex flex-row justify-between">
				<CardTitle className="text-sm">
					Recent Uploads ({folderTree.length})
				</CardTitle>

				<div className="flex flex-col gap-2">
					<Button
						variant="outline"
						isLoading={isLoading}
						onClick={fetchRecentFolders}
					>
						<RefreshCcw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
					</Button>
				</div>
			</CardHeader>

			<CardContent className="max-h-[400px] overflow-y-auto space-y-2">
				{folderTree.length > 0 ? (
					folderTree.map((folder) => (
						<FolderCard
							key={folder.folderId}
							folder={folder}
							onPreview={handlePreviewFolder}
							handleDeleteFolders={handleDeleteFolders}
						/>
					))
				) : (
					<div className="py-6 text-center text-gray-500">
						No recent uploads
					</div>
				)}
			</CardContent>
		</Card>
	);
};

export default RecentFolderCard;