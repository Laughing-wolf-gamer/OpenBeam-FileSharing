import { lazy, Suspense, useEffect, useMemo } from 'react';
import {
  	Clock,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useFolderUploadForm } from '../../hooks/useFolderUploadForm';

const FolderSkeleton = lazy(()=> import('../folder-upload/FolderSkeleton'));
const TextAreaSkeleton = lazy(()=> import('../folder-upload/TextAreaSkeleton'));
const AdvanceSkeleton = lazy(()=> import('../folder-upload/AdvanceSkeleton'));
const FolderDropZone = lazy(()=> import('../folder-upload/FolderDropZone'));
const UploadLoadingOverlay = lazy(()=> import('./UploadLoadingOverlay'));
const FolderPanel = lazy(() => import('../folder-upload/FolderPanel'));
const NotesForm = lazy(() => import('./NotesForm'));
const TagInputForm = lazy(() => import('./TagInputForm'));
const AdvanceSettings = lazy(() => import('./AdvanceSettings'));
const SimpleFolderUploader = () => {
	const{
		maxSubFolder,
		setMaxSubFolder,
		folders,
		uploadingFolder,
		setMaxUploadingSize,
		progress,
		setNote,
		setSendingEmails,
		isLocked,
		setIsLocked,
		unlockTime,
		setUnlockTime,
		isEncrypted,
		password,
		setPassword,
		expiration,
		setExpiration,
		requiredAccess,
		setRequiredAccess,
		deleteAfterDownload,
		setDeleteAfterDownload,
		deleteAfterFirstView,
		setDeleteAfterFirstView,
		maxAccesses,
		setMaxAccesses,
		inactivityDays,
		setInactivityDays,
		autoExtend,
		setAutoExtend,
		autoExtendThreshold,
		setAutoExtendThreshold,
		autoExtendBy,
		setAutoExtendBy,
		VISIBLE_LIMIT,
		isExpanded,
		toggleExpand,
		isShowAll,
		toggleShowAll,
		getFilesFromDataTransferItems,
		processFiles,
		handleRemoveNode,
		handleRemoveRootFolder,
		toggleEncryption,
		handleStartUpload,
		fetchRecentFolders,
		uploads,
		clearUpload,
		Setting,
		isFullLoading,
		setIsHuman,
		isUploading,
		Elapsed, 
		Speed,
		uploading,
	} = useFolderUploadForm();
	const navigate = useNavigate();
	const { user } = useAuth();

	useEffect(() => {
		const size = (user ? (Setting?.maximumUploadSizeRegistered ?? 1) : (Setting?.maximumUploadSizeOffline ?? 1)) * 1024 * 1024 * 1024;
		setMaxUploadingSize(size);
	}, [Setting, user]);

	useEffect(() => {
		fetchRecentFolders?.();
	}, []);

	useEffect(() => {
		if (uploads) {
			navigate(`/folder-preview/${uploads?.folderId}`);
			clearUpload?.();
		}
	}, [uploads, navigate, clearUpload]);

	const renderedFolders = useMemo(() => {
		return folders.map((folder,i) => (
			<FolderPanel
				key={folder.id}
				folder={folder}
				index={i}
				handleRemoveRootFolder={
					(index) => handleRemoveRootFolder(index)
				}
				handleRemoveNode={handleRemoveNode}
				isExpanded={isExpanded}
				isShowAll={isShowAll}
				toggleExpand={toggleExpand}
				toggleShowAll={toggleShowAll}
				VISIBLE_LIMIT={VISIBLE_LIMIT}
			/>
		));
	}, [
		folders,
		handleRemoveRootFolder,
		handleRemoveNode,
		isExpanded,
		isShowAll,
		toggleExpand,
		toggleShowAll,
		VISIBLE_LIMIT,
	]);
	

	return (
		<div className='rounded-xl relative border border-separate p-2 sm:p-4 max-w-full sm:max-w-3xl mx-auto bg-white dark:bg-gray-800 overflow-visible'>
			<div className={`w-full ${folders.length > 0 ? 'hidden' : ''} overflow-y-auto max-h-[60vh] min-h-[200px] overflow-auto custom-scroll`}>
				<FolderDropZone
					processFiles={processFiles}
					getFilesFromDataTransferItems={
						getFilesFromDataTransferItems
					}
				/>
			</div>


			<div className={`${folders.length > 0 ? '' : 'hidden'} mt-4 overflow-y-auto max-h-[60vh] overflow-auto custom-scroll transition-all`}>

				<Suspense fallback={<FolderSkeleton />}>
					{renderedFolders}
				</Suspense>
				<div className="mt-6 space-y-4">
					<div>
						<label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
							Add a Message (Optional)
						</label>
						<Suspense fallback={<TextAreaSkeleton />}>
							<NotesForm onChangeNotes={setNote} />
						</Suspense>
					</div>

					{/* Recipients */}
					<div>
						<label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
							Add Recipient Email (Optional)
						</label>
						<Suspense fallback={<TextAreaSkeleton />}>
							<TagInputForm
								isEditing
								placeholder="Add the recipient email..."
								className="w-full rounded-md border-gray-300 p-2 dark:border-gray-600 shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:focus:ring-primary-500 dark:focus:border-primary-500"
								onChange={setSendingEmails}
							/>
						</Suspense>
					</div>

					{/* Expiration + Advanced */}
					<div className="space-y-4">
						<section>
							<label className="flex items-center text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
								<Clock className="h-4 w-4 mr-1" />
								Set Expiration
							</label>
							<select
								value={expiration}
								onChange={(e) => setExpiration(e.target.value)}
								className="w-full border-dashed border-2 rounded-md border-gray-300 dark:border-gray-600 shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:focus:ring-primary-500 dark:focus:border-primary-500 dark:bg-gray-800 dark:text-white"
							>
								{Setting?.fileExpiresTime?.map((expire, index) => {
									const locked = expire?.requiredLogin && !user;
									return (
										<option disabled={locked} key={index} value={expire.value}>
											{expire.label} {locked && '(Locked for Guest)'}
										</option>
									);
								})}
							</select>
						</section>
						<section>
							<label className="flex items-center text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
								Max Subfolder Depth <span className="text-xs text-gray-500 dark:text-gray-400 ml-2">
									Note: Setting this to a lower value can help ensure that all files are uploaded successfully, especially if you have a large number of files or very deep folder structures.
								</span>
							</label>
							<select
								value={maxSubFolder}
								onChange={(e) => setMaxSubFolder(parseInt(e.target.value, 10))}
								className="w-full border-dashed border-2 rounded-md border-gray-300 dark:border-gray-600 shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:focus:ring-primary-500 dark:focus:border-primary-500 dark:bg-gray-800 dark:text-white"
							>
								<option value={1}>1</option>
								<option value={2}>2</option>
								<option value={3}>3</option>
								<option value={4}>4</option>
								<option value={5}>5</option>
							</select>
						</section>

						<Suspense fallback={<AdvanceSkeleton />}>
							<AdvanceSettings
								unlockTime={unlockTime}
								setUnlockTime={setUnlockTime}
								isLocked={isLocked}
								setIsLocked={setIsLocked}
								isEncrypted={isEncrypted}
								toggleEncryption={toggleEncryption}
								password={password}
								setPassword={setPassword}
								deleteAfterDownload={deleteAfterDownload}
								setDeleteAfterDownload={setDeleteAfterDownload}
								deleteAfterFirstView={deleteAfterFirstView}
								setDeleteAfterFirstView={setDeleteAfterFirstView}
								maxAccesses={maxAccesses}
								setMaxAccesses={setMaxAccesses}
								autoExtend={autoExtend}
								setAutoExtend={setAutoExtend}
								autoExtendThreshold={autoExtendThreshold}
								setAutoExtendThreshold={setAutoExtendThreshold}
								autoExtendBy={autoExtendBy}
								setAutoExtendBy={setAutoExtendBy}
								inactivityDays={inactivityDays}
								setInactivityDays={setInactivityDays}
								handleSubmit={handleStartUpload}
								requiredAccess={requiredAccess}
								setRequiredAccess={setRequiredAccess}
								uploadType="folder"
								uploadingFolder={uploadingFolder}
								uploading={isUploading}
								folderUploadProgress={progress}
								handleHumanVerify={setIsHuman}
							/>
						</Suspense>
					</div>
				</div>
			</div>
			<UploadLoadingOverlay
				Elapsed={Elapsed}
				Speed={Speed}
				uploading={uploading}
				totalProgress={progress}
				isFullLoading={isFullLoading}
			/>
		</div>
	);
};

export default SimpleFolderUploader;