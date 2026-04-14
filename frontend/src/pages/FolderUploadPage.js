import { lazy, Suspense, useEffect, useMemo } from 'react';
import { useNavigate} from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { CLIENT_URL } from '../config';
import { useData } from '../contexts/DataContext';
import { FaClock, FaFileAlt, FaQrcode } from 'react-icons/fa';
import { useFolderUploadForm } from '../hooks/useFolderUploadForm';


import SEOManager from '../hooks/SEOManager';
const FolderSkeleton = lazy(()=> import('../components/folder-upload/FolderSkeleton'));
const TextAreaSkeleton = lazy(()=> import('../components/folder-upload/TextAreaSkeleton'));
const AdvanceSkeleton = lazy(()=> import('../components/folder-upload/AdvanceSkeleton'));
const QuickNavButton = lazy(() => import('../components/common/QuickNavButton'));
const UploadLoadingOverlay = lazy(() => import('../components/layouts/UploadLoadingOverlay'));
const FolderPanel = lazy(() => import('../components/folder-upload/FolderPanel'));
const FolderDropZone = lazy(() => import('../components/folder-upload/FolderDropZone'));
const NotesForm = lazy(() => import('../components/layouts/NotesForm'));
const TagInputForm = lazy(() => import('../components/layouts/TagInputForm'));
const AdvanceSettings = lazy(() => import('../components/layouts/AdvanceSettings'));
const RecentFolderCard = lazy(() => import('../components/layouts/RecentFolderCard'));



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
	
	
	useEffect(()=>{
		if(uploads){
			navigate(`/folder-preview/${uploads?.folderId}`);
			clearUpload();
		}
	},[uploads])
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
		clearUpload,
		setMaxUploadingSize,
		fetchRecentFolders
	]);
	
	return (
		<div className="bg-gray-50 dark:bg-gray-900">
			<SEOManager
				title={
					seoSettings?.FolderUploadPageSeo?.title ||
					"Folder Upload – Openbeam"
				}
				description={
					seoSettings?.FolderUploadPageSeo
						?.description ||
					"Upload entire folders securely and easily with Openbeam."
				}
				keywords={
					seoSettings?.FolderUploadPageSeo
						?.keywords
					}
				canonical={`${CLIENT_URL}/folder-upload`}
			/>

			<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				<div className="text-center mb-12">
					<h2 className="text-3xl font-extrabold text-gray-900 dark:text-white sm:text-4xl">
						Upload Folder & Share
					</h2>

					<h4 className="mt-3 max-w-2xl mx-auto text-xl text-gray-600 dark:text-gray-300">
						Securely share folders with anyone,
						anywhere.
					</h4>
				</div>
				<div className="py-12 flex flex-col relative md:flex-row gap-8">
					<main className="mx-auto max-w-3xl w-full">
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

						{/* Folder list */}

						<Suspense fallback={<FolderSkeleton />}>
							{renderedFolders}
						</Suspense>

						{/* Message */}

						<section className="mt-6 space-y-4">
							<label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
								Add a Message (Optional)
							</label>

							<Suspense
								fallback={<TextAreaSkeleton />}
							>
								<NotesForm
									onChangeNotes={setNote}
								/>
							</Suspense>
						</section>

						{/* Email */}

						<section>
							<label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
								Add Recipient Email (Optional)
							</label>

							<Suspense
								fallback={<TextAreaSkeleton />}
							>
								<TagInputForm
									isEditing
									placeholder="Add the recipient email..."
									onChange={setSendingEmails}
								/>
							</Suspense>
						</section>

						{/* Expiration */}

						<section
							className='mb-6'
						>
							<label className="flex items-center text-sm sm:text-base font-medium text-gray-700 dark:text-gray-300 mb-1">
								<FaClock className="h-4 w-4 mr-1" />
								Set Expiration
							</label>
							<select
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
			</div>
		</div>
	);
};

