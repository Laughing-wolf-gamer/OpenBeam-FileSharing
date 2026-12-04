import { lazy, Suspense, useEffect, useMemo } from 'react';
import { useNavigate} from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { CLIENT_URL } from '../config';
import { useData } from '../contexts/DataContext';
import { FaClock, FaFileAlt, FaQrcode } from 'react-icons/fa';
import { Sparkles } from 'lucide-react';
import { useFolderUploadForm } from '../hooks/useFolderUploadForm';


import SEOManager from '../hooks/SEOManager';
import NotesSection from '../components/layouts/NotesSection';
import UploadLimitsNotice from '../components/layouts/UploadLimitsNotice';
import UploadPremiumFeatures from '../components/layouts/UploadPremiumFeatures';
import FolderSkeleton from '../components/folder-upload/FolderSkeleton';
import TextAreaSkeleton from '../components/folder-upload/TextAreaSkeleton';
import AdvanceSkeleton from '../components/folder-upload/AdvanceSkeleton';
import QuickNavButton from '../components/common/QuickNavButton';
import UploadLoadingOverlay from '../components/layouts/UploadLoadingOverlay';
import FolderPanel from '../components/folder-upload/FolderPanel';
import FolderDropZone from '../components/folder-upload/FolderDropZone';
import NotesForm from '../components/layouts/NotesForm';
import TagInputForm from '../components/layouts/TagInputForm';
import AdvanceSettings from '../components/layouts/AdvanceSettings';
import RecentFolderCard from '../components/layouts/RecentFolderCard';
import UploadGuides from '../components/blog/UploadGuides';



const SKELETON_ITEMS = Array.from({ length: 5 });

export const FolderUploadPage = () => {
	const{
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
		folderTree,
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
	const{
		seoSettings
	} = useData();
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
		const size = user 
			? (Setting?.maximumUploadSizeRegistered ?? 1) * 1024 * 1024 * 1024 
			: (Setting?.maximumUploadSizeOffline ?? 1) * 1024 * 1024 * 1024;

		setMaxUploadingSize(size);
	}, [Setting, user]);
	useEffect(()=>{
		fetchRecentFolders?.()
	},[])

	const renderedFolders = useMemo(() => {
		return folders.map((folder, index) => (
			<FolderPanel
				key={folder.id}
				folder={folder}
				index={index}
				handleRemoveRootFolder={handleRemoveRootFolder}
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
		clearUpload,
		setMaxUploadingSize,
		fetchRecentFolders
	]);
	
	return (
		<div className="bg-gray-50 dark:bg-gray-900">
			<SEOManager
				pageType='webpage'
				title={
					seoSettings?.FolderUploadPageSeo?.title ||
					"Folder Upload – Openbeam"
				}
				description={
					seoSettings?.FolderUploadPageSeo?.description || "Upload entire folders securely and easily with Openbeam."
				}
				keywords={
					seoSettings?.FolderUploadPageSeo
						?.keywords
					}
				canonical={`${CLIENT_URL}/folder-upload`}
			/>

			<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				<div className="text-center mb-12">
					<h1 className="text-3xl font-extrabold text-gray-900 dark:text-white sm:text-4xl">
						Upload Folder & Share
					</h1>

					<h4 className="mt-3 max-w-2xl mx-auto text-xl text-gray-600 dark:text-gray-300">
						Securely share folders with anyone,
						anywhere.
					</h4>
				</div>
				<div className="pb-8 flex flex-col relative md:flex-row gap-8">
					<main className="mx-auto max-w-3xl w-full border border-gray-200 dark:border-gray-800 rounded-xl p-6 bg-white dark:bg-gray-800 shadow">
						<h2 className="text-3xl dark:text-white font-bold mb-4">
							Select Folders
						</h2>
						<UploadLoadingOverlay
							Elapsed={Elapsed}
							Speed={Speed}
							uploading={uploading}
							totalProgress={progress}
							isFullLoading={isFullLoading}
						/>
						<FolderDropZone
							processFiles={processFiles}
							getFilesFromDataTransferItems={
								getFilesFromDataTransferItems
							}
						/>
						<Suspense fallback={<FolderSkeleton />}>
							{renderedFolders}
						</Suspense>

						<section>
							<label className="block my-6 text-sm font-medium text-gray-700 dark:text-gray-300">
								Add Recipient Email (Optional)
							</label>

							<TagInputForm
								isEditing
								placeholder="Add the recipient email..."
								onChange={setSendingEmails}
							/>
						</section>

						<NotesSection setNote={setNote} />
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
						<UploadLimitsNotice
							scope="folder"
							totalFiles={uploadingFolder.length}
							deleteAfterDownload={deleteAfterDownload}
							isLocked={isLocked}
							autoExtend={autoExtend}
							requiredAccess={requiredAccess}
							maxAccesses={maxAccesses}
							inactivityDays={inactivityDays}
							onPurchaseTokens={()=> navigate('/pricing')}
						/>
						<section
							className='mb-6'
						>
							<label className="flex items-center text-sm sm:text-base font-medium text-gray-700 dark:text-gray-300 mb-1">
								<FaClock className="h-4 w-4 mr-1" />
								Set Expiration
							</label>
							<select
								defaultValue={Setting?.defaultExpiration || "60m"}
								value={expiration}
								onChange={(e) => setExpiration(e.target.value)}
								className="w-full border-dashed border-2 rounded-md border-gray-300 dark:border-gray-600 shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-800 dark:text-white text-sm sm:text-base"
							>
								{Setting?.fileExpiresTime?.map((expire, index) => {
									const locked = expire?.requiredLogin && !user;
									return (
										<option disabled={locked} key={index} value={expire.value}>
											{expire.label} {locked && '(Log In to Unloack)'}
										</option>
									);
								})}
							</select>
						</section>

						{/* Advanced */}

						<Suspense
							fallback={<AdvanceSkeleton />}
						>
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
								uploadType={'folder'}
								uploadingFolder={uploadingFolder}
								uploading={isUploading}
								folderUploadProgress={progress}
								handleHumanVerify={setIsHuman}
							/>
						</Suspense>
					</main>

					{/* RIGHT SIDE */}

					<aside className="md:min-w-[400px] sticky self-start top-10 w-full">
						<Suspense
							fallback={
								<div className="rounded-2xl border p-4">
									<div className="space-y-3">
										{SKELETON_ITEMS.map(
											(_, i) => (
												<div
												key={i}
												className="h-14 bg-gray-100 dark:bg-gray-800 rounded-lg animate-pulse"
												/>
											)
										)}
									</div>
								</div>
							}
						>
							<RecentFolderCard
								folderTree={folderTree}
							/>
						</Suspense>
						<QuickNavButton
							quickNavItems={[
								{
									title: "File Upload",
									description: "Uploads files",
									icon: <FaFileAlt className="h-4 w-4 sm:h-5 sm:w-5" />,
									link: "/upload",
									bgColor: "bg-primary-100 text-primary-600 group-hover:bg-primary-600 group-hover:text-white"
								},
								{
									title: "WebCam Share",
									description: "Share Files via webcam feed",
									icon: <FaQrcode className="h-4 w-4 sm:h-5 sm:w-5" />,
									link: "/?qr=true",
									bgColor: "bg-pink-100 text-blue-600 group-hover:bg-green-600 group-hover:text-white"
								}
							]}
						/>
					</aside>
				</div>
				<UploadPremiumFeatures />
				<UploadGuides folders />
			</div>
		</div>
	);
};

