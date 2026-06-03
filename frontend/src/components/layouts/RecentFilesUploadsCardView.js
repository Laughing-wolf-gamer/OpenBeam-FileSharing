import { RefreshCcw, Trash } from "lucide-react";
import { memo, useCallback, useState, useDeferredValue, lazy, Suspense, useMemo } from "react";
import { useDispatch } from "react-redux";
import { CLIENT_URL } from "../../config";
import { useAuth } from "../../contexts/AuthContext";
import { deleteBulk, deleteUploads, deleteUploadUnique, deleteUploadUniqueBulk, replaceUploadedFile, setShareFile } from "../../store-slice/upload-slice";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/Card";
import { Button } from "../ui/Button";
import logger from "../../utils/logger.utils";
import { isBrowser } from "../../utils/browser";
import { useToast } from "../../hooks/use-toast";
import { useUploading } from "../../contexts/UploadingContext";
import { hasSubscriptionFeature, SUBSCRIPTION_FEATURES } from "../../utils/subscriptionEntitlements";
const RecentUploadsWithActions = lazy (() => import("./RecentUploadsWithActions"));

const MAX_SELECTED_FILES = 5;

export function RecentFilesUploadsCardView() {
	const dispatch = useDispatch();
	const { user } = useAuth();
	const { toast } = useToast();
	const{
		isLoading,
		RecentUploads,
		fetchRecentFiles
	} = useUploading();
	const [selectedFiles, setSelectedFiles] = useState([]);
	const canReplaceFiles = useMemo(() => (
		hasSubscriptionFeature(user, SUBSCRIPTION_FEATURES.FILE_REPLACE_KEEP_LINK)
	), [user]);

	const deferredUploads = useDeferredValue(RecentUploads);
	const reloadFiles = ()=>{
		setSelectedFiles([]);
		fetchRecentFiles?.();
	}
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
			
		} catch (error) {
			logger.error("Error deleting files:", error);
			toast({
				title: 'Error',
				description: 'An error occurred while deleting files.',
				variant: 'destructive',
			});
		}finally{
			setSelectedFiles([]);
		}
	}, [dispatch, selectedFiles, user]);

	const handleSelectFile = (id) => {
		if(!id) return;
		const isSelected = selectedFiles.includes(id);
		logger.info(`Selecting file ${id}. Selected: ${isSelected}`, selectedFiles);
		if (isSelected) {
			setSelectedFiles((prev) => prev.filter((fileId) => fileId !== id));
			return;
		}
		const canSelectMore = selectedFiles.length < MAX_SELECTED_FILES;
		if(!canSelectMore) {
			toast({
				title: "Selection Limit Reached",
				description: `You can only select up to ${MAX_SELECTED_FILES} files at a time.`,
				variant: "warning"
			});
			return;
		}
		setSelectedFiles((prev) => [...prev, id]);
	}
	const handleReplaceFile = useCallback(async (fileId, replacementFile) => {
		if (!canReplaceFiles) {
			toast({
				title: 'Premium Feature',
				description: 'Replace File Without Changing Link requires premium subscription.',
				variant: 'warning',
			});
			return;
		}

		try {
			await dispatch(replaceUploadedFile({ id: fileId, file: replacementFile })).unwrap();
			toast({
				title: 'Success',
				description: 'File replaced without changing link.',
				variant: 'success',
			});
			reloadFiles?.();
		} catch (error) {
			toast({
				title: 'Replace Failed',
				description: error?.message || 'Unable to replace file',
				variant: 'destructive',
			});
		}
	}, [dispatch, canReplaceFiles, reloadFiles, toast]);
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
					Recent Uploads ({deferredUploads?.length || 0})
				</CardTitle>

				<div className="flex flex-col items-center gap-2">
					<Button
						variant="outline"
						size="xs"
						isLoading={isLoading}
						disabled={isLoading}
						onClick={reloadFiles}
						className="p-1"
					>
						{isLoading ? (
							<span className="flex items-center gap-2">
								<RefreshCcw className="animate-spin h-4 w-4" />
								Loading...
							</span>
						) : (
							<span className="flex items-center gap-2">
								<RefreshCcw className="h-4 w-4" />
								Refresh
							</span>
						)}
					</Button>

					{selectedFiles.length > 0 && (
						<Button
							variant="destructive"
							size="sm"
							onClick={handleDeleteFiles}
						>
							<Trash className="h-4 w-4 mr-1" />
							Delete ({selectedFiles.length})
						</Button>
					)}
				</div>
			</CardHeader>

			<CardContent className="overflow-y-auto max-h-[450px] space-y-3">
				{deferredUploads?.length > 0 ? (
					<Suspense
						fallback={
							<div className="p-4 text-center">
								Loading uploads...
							</div>
						}
					>
						<div className="space-y-4">
							{deferredUploads.map((file, index) => (
								<RecentUploadsWithActions
									key={file._id || index}
									file={file}
									isSelected={selectedFiles.includes(file.fileId)}
									onCopy={handleCopy}
									onSelect={handleSelectFile}
									onReplace={handleReplaceFile}
									canReplace={canReplaceFiles}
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

