import { lazy, Suspense, useEffect, useMemo } from 'react';
import {
  	Clock,
	Sparkles,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useFolderUploadForm } from '../../hooks/useFolderUploadForm';
import UploadLimitsNotice from './UploadLimitsNotice';
import logger from '../../utils/logger.utils';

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
		handleReorderNode,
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

	const estimatedBaseUploadTokenCost = useMemo(() => {
		const raw = process.env.REACT_APP_UPLOAD_BASE_TOKEN_COST;
		const n = raw == null ? 0 : Number(raw);
		if (!Number.isFinite(n) || n <= 0) return 0;
		return Math.floor(n);
	}, []);

	const estimatedPremiumFeatureTokenCost = useMemo(() => {
		const raw = process.env.REACT_APP_UPLOAD_PREMIUM_TOKEN_COST;
		const n = raw == null ? 1 : Number(raw);
		if (!Number.isFinite(n) || n < 0) return 1;
		return Math.floor(n);
	}, []);

	const folderTokenMultiplierEstimate = useMemo(() => {
		const raw = process.env.REACT_APP_UPLOAD_FOLDER_TOKEN_MULTIPLIER;
		logger.log('Folder token multiplier raw value', { raw });
		const n = raw == null ? 1 : Number(raw);
		if (!Number.isFinite(n) || n <= 0) return 1;
		return Math.floor(n);
	}, []);

	const premiumFeatureCountEstimate = useMemo(() => {
		if (!user) return 0;
		let count = 0;
		if (deleteAfterDownload) count += 1;
		if (isLocked) count += 1;
		if (autoExtend) count += 1;
		if (requiredAccess) count += 1;
		if (Number.isFinite(Number(maxAccesses)) && Number(maxAccesses) > 0) count += 1;
		if (Number.isFinite(Number(inactivityDays)) && Number(inactivityDays) > 0) count += 1;
		return count;
	}, [
		autoExtend,
		deleteAfterDownload,
		inactivityDays,
		isLocked,
		maxAccesses,
		requiredAccess,
		user,
	]);

	const isPremiumUser = useMemo(() => {
		if (!user) return false;
		if (user.role === 'admin' || user.role === 'superadmin') return true;
		return Boolean(user.hasActiveSubscription);
	}, [user]);

	const tokensPerFileEstimate = useMemo(() => {
		if (!user || isPremiumUser) return 0;
		const premiumPerFileCost = premiumFeatureCountEstimate * estimatedPremiumFeatureTokenCost;
		return Math.max(0, (estimatedBaseUploadTokenCost + premiumPerFileCost) * folderTokenMultiplierEstimate);
	}, [
		estimatedBaseUploadTokenCost,
		estimatedPremiumFeatureTokenCost,
		folderTokenMultiplierEstimate,
		isPremiumUser,
		premiumFeatureCountEstimate,
		user,
	]);

	const estimatedTotalTokens = useMemo(() => {
		if (!user || isPremiumUser) return 0;
		const totalFiles = Math.max(1, Number(uploadingFolder?.length || 0));
		return tokensPerFileEstimate * totalFiles;
	}, [isPremiumUser, tokensPerFileEstimate, uploadingFolder?.length, user]);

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
				handleReorderNode={handleReorderNode}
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
		handleReorderNode,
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
						{user ? (
							<div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-800 px-3 py-2 text-sm">
								<div className="flex items-center justify-center sm:justify-start gap-2 dark:text-white">
									<Sparkles className="w-4 h-4 text-amber-500 flex-shrink-0" />
									<div className="flex flex-col items-center sm:items-start">
										<span className="font-medium text-center sm:text-left">
											{isPremiumUser ? 'Premium User' : `Spending ${estimatedTotalTokens} Tokens`}
										</span>
										{!isPremiumUser ? (
											<span className="text-[11px] text-gray-500 dark:text-gray-400 text-center sm:text-left">
												{estimatedBaseUploadTokenCost} base + {premiumFeatureCountEstimate} premium x {estimatedPremiumFeatureTokenCost} x {folderTokenMultiplierEstimate} = {tokensPerFileEstimate}/file
											</span>
										) : null}
									</div>
								</div>
							</div>
						) : null}
						<section>
							<label className="flex items-center text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
								<Clock className="h-4 w-4 mr-1" />
								Set Expiration
							</label>
							<select
								value={expiration}
								defaultValue={Setting?.defaultExpiration || "60m"}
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