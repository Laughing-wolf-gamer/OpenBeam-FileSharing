import { RefreshCcw, Trash } from "lucide-react";
import { memo, useCallback, useState, useDeferredValue, lazy, Suspense } from "react";
import { useDispatch } from "react-redux";
import { CLIENT_URL } from "../../config";
import { useAuth } from "../../contexts/AuthContext";
import { deleteBulk, deleteUploads, deleteUploadUnique, deleteUploadUniqueBulk, setShareFile } from "../../store-slice/upload-slice";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/Card";
import { Button } from "../ui/Button";
import logger from "../../utils/logger.utils";
import { isBrowser } from "../../utils/browser";
import { useToast } from "../../hooks/use-toast";
import { useUploading } from "../../contexts/UploadingContext";
import { FixedSizeList as List } from 'react-window';
const RecentUploadsWithActions = lazy (() => import("./RecentUploadsWithActions"));



function RecentFilesUploadsCardViewInner() {
	const dispatch = useDispatch();
	const { user } = useAuth();
	const { toast } = useToast();
	const{
		isLoading,
		RecentUploads,
		fetchRecentFiles
	} = useUploading();
	const [selectedFiles, setSelectedFiles] = useState([]);


	const deferredUploads = useDeferredValue(RecentUploads);
	const handleDeleteFiles = useCallback(async() => {
		if (selectedFiles.length <= 0) return;
		const isBulk = selectedFiles.length > 1;
		try {
			if (user) {
				await dispatch(isBulk ? deleteBulk(selectedFiles) : deleteUploads(selectedFiles[0])).unwrap();
			} else {
				await dispatch(isBulk ? deleteUploadUniqueBulk(selectedFiles) : deleteUploadUnique(selectedFiles[0])).unwrap();
			}
			toast({
				title: 'Files Deleted',
				description: `${selectedFiles.length} file(s) deleted successfully.`,
				variant: 'success',
			});
			setSelectedFiles([]);
		} catch (error) {
			logger.error("Error deleting files:", error);
			toast({
				title: 'Error',
				description: 'An error occurred while deleting files.',
				variant: 'destructive',
			});
		}
	}, [dispatch, selectedFiles, user]);

	const handleSelectFile = useCallback(
		(id) => {
			logger.info("Toggling selection for file ID:", id);
			setSelectedFiles((prev) =>
				prev.includes(id) ? prev.filter((fileId) => fileId !== id) : [...prev, id]
			);
		},
		[]
	);
	const handleCopy = (fileId) => {
		if(!fileId) return;
		if(isBrowser){
			logger.info("Copying file ID to clipboard:", fileId);
			const shareUrl = `${CLIENT_URL}/share/${fileId}`;
			window.open(shareUrl, "_blank", "noopener,noreferrer");
		}
		dispatch(setShareFile({id:fileId}));
	}
	return (
		<Card className="shadow-md rounded-2xl border border-gray-200 dark:border-gray-700 min-w-full md:min-w-[400px]">
			<CardHeader className="flex flex-row items-center justify-between pb-2">
				<CardTitle className="text-base font-semibold">
					Recent Uploads ({deferredUploads.length})
				</CardTitle>
				<div
					className="flex flex-col items-center gap-2 group-hover:opacity-100 transition-opacity duration-200"
				>
					<Button
						variant="outline"
						size="xs"
						isLoading={isLoading}
						disabled={isLoading}
						onClick={fetchRecentFiles}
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
						selectedFiles.length > 0 &&
						(
							<Button
								variant="destructive"
								size="sm"
								onClick={handleDeleteFiles}
								disabled={selectedFiles.length <= 0}
								className={`transition-all duration-200 ${
									selectedFiles.length > 0
									? "opacity-100 translate-y-0"
									: "opacity-0 -translate-y-1 pointer-events-none"
								}`}
							>
								<Trash className="h-4 w-4 mr-1" />
								Delete ({selectedFiles.length})
							</Button>
						)
					}
				</div>
			</CardHeader>

			<CardContent className="overflow-y-auto max-h-[450px] space-y-3">
				{deferredUploads?.length > 0 ? (
					<Suspense fallback={<div className="p-4 text-center">Loading uploads...</div>}>
					<div className="space-y-4">
						{deferredUploads.map((file, index) => (
						<RecentUploadsWithActions
							key={file._id || index}
							file={file}
							index={index}
							onCopy={handleCopy}
							selectedFiles={selectedFiles}
							onSelect={handleSelectFile}
						/>
						))}
					</div>
					</Suspense>
				) : (
					<div className="py-10 text-center text-gray-500 dark:text-gray-400">
					No recent uploads found.
					</div>
				)}
			</CardContent>
		</Card>
	);
}

const areEqual = (prev, next) => {
	if (prev.RecentUploads === next.RecentUploads) return true;
	const a = prev.RecentUploads || [];
	const b = next.RecentUploads || [];
	if (a.length !== b.length) return false;
	const lastA = a[a.length - 1]?._id ?? a[a.length - 1];
	const lastB = b[b.length - 1]?._id ?? b[b.length - 1];
	return lastA === lastB;
};

export const RecentFilesUploadsCardView = memo(RecentFilesUploadsCardViewInner, areEqual);