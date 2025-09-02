import { useState } from "react";
import { useDispatch } from "react-redux";
import { useAuth } from "../../contexts/AuthContext";
import { removeFolder, removeFolderBulkUniqueId, removeFoldersBulk, removeFolderUniqueId } from "../../store-slice/upload-slice";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/Card";
import { Button } from "../ui/Button";
import {motion} from 'framer-motion';
import { LazyLoadImage } from "react-lazy-load-image-component";
import { Eye, FolderOpen, Trash } from "lucide-react";
import { formatBytes } from "../../utils/fileUtils";
import { useExpirationCountdown } from "../../hooks/useExpirationCountdown";
import { useUnlockCountdown } from "../../hooks/useUnlockCountdown";
import logger from "../../utils/logger.utils";
const RecentFolderCard = ({ folderTree }) => {
	const dispatch = useDispatch();
	const [selectedFolders, setSelectedFolders] = useState([]);
	
	const {user} = useAuth();
	const toggleFolderSelection = (folderId) => {
		setSelectedFolders((prev) =>
		prev.includes(folderId)
			? prev.filter((id) => id !== folderId)
			: [...prev, folderId]
		);
	};

	const handlePreviewFolder = (folderId) => {
		window.open(`/folder-preview/${folderId}`, "_blank", "noopener,noreferrer");
	};
	const HandleDeleteFolders = () => {
		if(user){
			if(selectedFolders.length > 1) {
				dispatch(removeFoldersBulk(selectedFolders));
			}else{
				dispatch(removeFolder(selectedFolders[0]));
			}
		}else{
			if(selectedFolders.length > 1) {
				dispatch(removeFolderBulkUniqueId(selectedFolders));
			}else{
				dispatch(removeFolderUniqueId(selectedFolders[0]));
			}
		}
		setSelectedFolders([]);
	};
	logger.log("expirationText: ",folderTree)
	return (
		<Card className="shadow-md rounded-2xl mt-12 border min-w-full md:min-w-[400px] border-gray-200 dark:border-gray-700">
			<CardHeader className="pb-2 flex flex-row">
				<CardTitle>Recent Uploads 📁 ({folderTree?.length || 0})</CardTitle>
				<Button
					variant="danger"
					size="sm"
					className={`ml-2 rounded-lg ${selectedFolders.length === 0 ? 'opacity-0 cursor-not-allowed' : ''}`}
					onClick={HandleDeleteFolders}
				>
					<Trash color='red' className={`h-4 w-4 mr-1`} />
					<span>Delete Selected</span>
				</Button>
			</CardHeader>
			<CardContent
				className={"overflow-y-auto max-h-[1150px]"}
			>
				<div className="space-y-3">
					{folderTree.map((folder, index) => (
						<FolderCard
							key={folder.folderId}
							folder={folder}
							index={index}
							toggleFolderSelection={toggleFolderSelection}
							handlePreviewFolder={handlePreviewFolder}
							selectedFolders={selectedFolders}
						/>
					))}
				</div>
			</CardContent>
		</Card>
	);
};

const FolderCard = ({
	folder,
	index,
	toggleFolderSelection,
	handlePreviewFolder,
	selectedFolders
}) => {
	const { isUnlocked, unlockCountdown } = useUnlockCountdown(folder?.unlockTime);
	const expirationText = useExpirationCountdown(folder?.expiresAt); // Pass expiresAt
	
	return (
		<motion.div
			key={index}
			initial={{ opacity: 0, y: 10 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ duration: 0.2, delay: index * 0.05 }}
			className={`flex items-center gap-4 p-4 rounded-xl border cursor-pointer transition ${
				selectedFolders.includes(folder.folderId)
					? "bg-primary-50 dark:bg-primary-900/20 border-primary-300"
					: "bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
			}`}
			onClick={() => toggleFolderSelection(folder.folderId)}
		>
			{/* Thumbnail */}
			<div className="flex-shrink-0 h-12 w-12">
				{folder.thumbnail ? (
					<LazyLoadImage
						src={folder.thumbnail}
						alt={folder.name}
						className="h-12 w-12 rounded-lg object-cover shadow-sm"
						effect="blur"
					/>
				) : (
					<div className="h-12 w-12 rounded-lg bg-gray-100 dark:bg-gray-800 flex items-center justify-center shadow-sm">
						<FolderOpen className="h-6 w-6 text-gray-400" />
					</div>
				)}
			</div>

			{/* Details */}
			<div className="flex-1 min-w-0">
				<p className="text-sm font-semibold text-gray-900 dark:text-white truncate">
					{folder.name}
				</p>
				<p className="text-xs text-gray-500 dark:text-gray-400 truncate">
					{folder?.description || "No description"}
				</p>

				{/* Meta info */}
				<div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs text-gray-500 dark:text-gray-400">
					<span>{folder.totalFiles} files</span>
					<span>{formatBytes(folder.totalFolderSize)}</span>
					<span>{new Date(folder.createdAt).toLocaleDateString()}</span>
				</div>

				{/* Expiration and Unlock info */}
				<div className="mt-2">
					{expirationText && (
						<span className="font-bold text-red-600 text-xs mr-2">
							Expires: {expirationText}
						</span>
					)}
					{folder?.unlockTime && (
						<span className="font-bold text-indigo-600 text-xs">
							Unlocks in: {unlockCountdown}
						</span>
					)}
				</div>
			</div>

			{/* Preview Button */}
			<Button
				variant="outline"
				size="sm"
				className="rounded-lg"
				onClick={(e) => {
					e.stopPropagation();
					handlePreviewFolder(folder.folderId);
				}}
			>
				<Eye className="h-4 w-4 mr-1" />
				Preview
			</Button>
		</motion.div>
	)
}

export default RecentFolderCard;