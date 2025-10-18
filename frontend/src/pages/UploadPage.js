import { useState, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import { Clock, Trash } from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastingContext';
import { useSettings } from '../contexts/SettingContext';
import { useUploading } from '../contexts/UploadingContext';
import { generateRandomPassword } from '../utils/fileUtils';
import { CLIENT_URL, generateId, getExpiresTime } from '../config';
import FileDropZone from '../components/layouts/FileDropZone';
import SelectedFilesList from '../components/layouts/SelectedFilesList';
import NotesForm from '../components/layouts/NotesForm';
import TagInputForm from '../components/layouts/TagInputForm';
import logger from '../utils/logger.utils';

import AdvanceSettings from '../components/layouts/AdvanceSettings';
import RecentUploadsWithActions from '../components/layouts/RecentUploadsWithActions';
import { useDispatch } from 'react-redux';
import { deleteBulk, deleteUploads, deleteUploadUnique, deleteUploadUniqueBulk, mergeFileToZip, mergeFileToZipUniqueId, setShareFile } from '../store-slice/upload-slice';
import { Button } from '../components/ui/Button';
import SEOManager from '../hooks/SEOManager';
import { useData } from '../contexts/DataContext';



export const UploadPage = () => {
	const{
		seoSettings,
	} = useData();
    const { 
		uploadFile, 
		uploading, 
		progresses,
		getFileProgress, 
		RecentUploads, 
		fetchRecentFiles,
		createUploadAttempt,
		markUploadSuccess,
		markUploadFail
	} = useUploading();
    const { Setting } = useSettings();
    const { user } = useAuth();
    const { toast } = useToast();
    const navigate = useNavigate();
	const dispatch = useDispatch();
    // Local state
	const[isFullLoading,setIsFullLoading] = useState(false);
    const [files, setFiles] = useState([]);
    const [disabledFiles, setDisabledFiles] = useState([]); // Track disabled files during upload
    const [shareIds, setShareIds] = useState({}); // map original temp file id -> generated share id
    const [note, setNote] = useState('');
	const [mergeingFileIds, setMergeingFileIds] = useState([]);
    const [sendingEmails, setSendingEmails] = useState([]);
    const [isExpanded, setIsExpanded] = useState(true);
    const [expiration, setExpiration] = useState('60m');
    const [maxUploadingSize, setMaxUploadingSize] = useState(7);
    const [isLocked, setIsLocked] = useState(false);
    const [unlockTime, setUnlockTime] = useState('');
    const [isEncrypted, setIsEncrypted] = useState(false);
    const [password, setPassword] = useState('');
    // Smart Expiry & Ephemeral
    const [deleteAfterDownload, setDeleteAfterDownload] = useState(false);
    const [deleteAfterFirstView, setDeleteAfterFirstView] = useState(false);
    const [maxAccesses, setMaxAccesses] = useState('');
    const [inactivityDays, setInactivityDays] = useState('');
    const [requiredAccess, setRequiredAccess] = useState(false);
    const [autoExtend, setAutoExtend] = useState(false);
    const [autoExtendThreshold, setAutoExtendThreshold] = useState(5);
    const [autoExtendBy, setAutoExtendBy] = useState('1d');

    // Dropzone
    const onDrop = useCallback((acceptedFiles) => {
        const newFiles = acceptedFiles.map(f => Object.assign(f, { id: generateId() }));
        setFiles(prev => [...prev, ...newFiles]);
    }, []);
    const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, maxSize: maxUploadingSize * 1024 * 1024 * 1024 });

    // Adjust max upload size when settings or user change
    useEffect(() => {
        setMaxUploadingSize(user ? (Setting?.maximumUploadSizeRegistered ?? 1) : (Setting?.maximumUploadSizeOffline ?? 1));
    }, [Setting, user]);

    // Disable files that are currently uploading
    const isFileUploading = useCallback((id) => {
        return uploading && progresses && progresses[id] && progresses[id].status === 'uploading';
    }, [uploading, progresses]);

    // Remove file handler (with upload disable check)
    const removeFile = useCallback((id) => {
        // If file is uploading, disable removal
        if (isFileUploading(id)) {
            setDisabledFiles(prev => [...prev, id]);
            return;
        }
        setFiles(f => f.filter(x => x.id !== id));
    }, [isFileUploading]);

    // Cross button handler for removing file (always allow)
    const handleCrossRemove = useCallback((id) => {
        setFiles(f => f.filter(x => x.id !== id));
        setDisabledFiles(prev => prev.filter(fid => fid !== id));
    }, []);

    const toggleEncryption = useCallback(() => {
        if(!user){
            return;
        }
        setIsEncrypted(prev => {
            if (!prev && !password) setPassword(generateRandomPassword());
            return !prev;
        });
    }, [user, password]);
	const uploadAndMergeToZip = useCallback(async (options) => {
		toast('info', 'Merging files to zip and uploading. Please wait...');
		if (mergeingFileIds.length < 2) {
			toast('info', 'Please select at least 2 files to merge.');
			return;
		}
		if (!files.length) return;
		// Validate unlock time
		if (isLocked && unlockTime) {
			const unlockDate = new Date(unlockTime);
			const expiresAt = getExpiresTime(expiration);
			if (expiresAt.getTime() <= unlockDate.getTime()) {
				toast('error', 'Expiration time must be later than the unlock time.');
				return;
			}
		}
		// Emails
		const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
		if (!sendingEmails.every(e => emailRegex.test(e))) {
			toast('error', 'Invalid email addresses');
			return;
		}
		try {
			if(user){
				await dispatch(mergeFileToZip({
					fileIds: mergeingFileIds,
					...options,
				})).unwrap();
			}else{
				await dispatch(mergeFileToZipUniqueId({
					fileIds: mergeingFileIds,
					...options
				})).unwrap();
			}
		} catch (err) {
			logger.error('Zip upload failed', err);
			toast('error', err.message || 'Upload failed');
		}finally{
			setMergeingFileIds([]);
			navigate(`/recent-file`);
		}
	},[
		dispatch,
		mergeingFileIds,
		navigate,
		files,
		isLocked,
		unlockTime,
		expiration,
		sendingEmails,
		toast,
		user,
		setMergeingFileIds,
	])
    const handleSubmit = useCallback(async (guestEmail) => {
        if (!files.length) return;
		
        // Validate unlock time
        if (isLocked && unlockTime) {
            const unlockDate = new Date(unlockTime);
            const expiresAt = getExpiresTime(expiration);
            if (expiresAt.getTime() <= unlockDate.getTime()) {
                toast('error', 'Expiration time must be later than the unlock time.');
                return;
            }
        }

        // Emails
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!sendingEmails.every(e => emailRegex.test(e))) {
            toast('error', 'Invalid email addresses');
            return;
        }
		setIsFullLoading(true);
        try {
			const attempt = await createUploadAttempt({
				userId: user?._id,
				guestEmail,
				recipientEmails: sendingEmails,
				files,
				note,
				zipMerged: (mergeingFileIds?.length || 0) > 1,
			});
            if (files.length === 1) {
                const tempId = files[0].id;
                const id = files[0].id; // generateId();
                // map early so progress updates reference correct share id
                setShareIds(prev => ({ ...prev, [tempId]: id }));
                const shareDetails = {
                    id,
                    uploadedBy: user ? user.email : guestEmail,
                    file: files[0],
                    sendingEmail: sendingEmails.length ? sendingEmails : [],
                    note: note.trim(),
                    type: files[0].type,
                    createdAt: Date.now(),
                    expiresAt: expiration,
                    downloadCount: 0,
                    encrypted: user ? isEncrypted : false,
                    password: user ? (isEncrypted ? password : '') : '',
                    isLocked,
                    unlockTime: user ? (isLocked ? unlockTime : null) : null,
                    deleteAfterDownload: user ? deleteAfterDownload : false,
                    deleteAfterFirstView: user ? deleteAfterFirstView : false,
                    maxAccesses: user ? (maxAccesses ? parseInt(maxAccesses,10) : null) : null,
                    inactivityDays: user ? (inactivityDays ? parseInt(inactivityDays,10) : null) : null,
                    autoExtend: user ? autoExtend : false,
                    autoExtendThreshold: user ? (autoExtend ? parseInt(autoExtendThreshold,10) : null) : null,
                    autoExtendBy: user ? (autoExtend ? autoExtendBy : null) : null,
					requiredAccess: user ? requiredAccess : false
                };
                
                const { fileUrl } = await uploadFile(shareDetails) || {};
                if (fileUrl) {
                    setShareIds(prev => ({ ...prev, [tempId]: id }));
					setIsFullLoading(false);
					await markUploadSuccess({ shareIds: Object.values(shareIds || {}) });
                    navigate(`/share/${id}`);
                }
                return;
            }
            const uploadedIds = [];
            for (let i = 0; i < files.length; i++) {
				const f = files[i];
				const tempId = f.id;
				const id = files[i].id; // generateId();
				setShareIds(prev => ({ ...prev, [tempId]: id }));
				const shareDetails = {
					id,
					file: f,
					uploadedBy: user ? user.email : guestEmail,
					sendingEmail: sendingEmails.length ? sendingEmails : [],
					note: note.trim(),
					type: f.type,
					createdAt: Date.now(),
					expiresAt: expiration,
					downloadCount: 0,
					encrypted: user ? isEncrypted : false,
					password: user ? (isEncrypted ? password : '') : '',
					isLocked,
					unlockTime: user ? (isLocked ? unlockTime : null) : null,
					deleteAfterDownload: user ? deleteAfterDownload : false,
					deleteAfterFirstView: user ? deleteAfterFirstView : false,
					maxAccesses: user ? (maxAccesses ? parseInt(maxAccesses,10) : null) : null,
					inactivityDays: user ? (inactivityDays ? parseInt(inactivityDays,10) : null) : null,
					autoExtend: user ? autoExtend : false,
					autoExtendThreshold: user ? (autoExtend ? parseInt(autoExtendThreshold,10) : null) : null,
					autoExtendBy: user ? (autoExtend ? autoExtendBy : null) : null,
					requiredAccess: user ? requiredAccess : false
				};
				
				logger.info(`Uploaded ${files[i].id}`,mergeingFileIds);
				const { fileUrl } = await uploadFile(shareDetails) || {};
				if (fileUrl) {
					uploadedIds.push(id);
					setShareIds(prev => ({ ...prev, [tempId]: id }));
				} else break;
			}
			if(mergeingFileIds.length > 0){
				uploadAndMergeToZip({
					uploadedBy: user ? user.email : guestEmail,
					sendingEmails: sendingEmails.length ? sendingEmails : [],
					note: note.trim(),
					expiration,
					downloadCount: 0,
					isEncrypted: user ? isEncrypted : false,
					password: user ? (isEncrypted ? password : '') : '',
					isLocked,
					unlockTime: user ? (isLocked ? unlockTime : null) : null,
					deleteAfterDownload: user ? deleteAfterDownload : false,
					deleteAfterFirstView: user ? deleteAfterFirstView : false,
					maxAccesses: user ? (maxAccesses ? parseInt(maxAccesses,10) : null) : null,
					inactivityDays: user ? (inactivityDays ? parseInt(inactivityDays,10) : null) : null,
					autoExtend: user ? autoExtend : false,
					autoExtendThreshold: user ? (autoExtend ? parseInt(autoExtendThreshold,10) : null) : null,
					autoExtendBy: user ? (autoExtend ? autoExtendBy : null) : null,
					requiredAccess: user ? requiredAccess : false
				})
			}else{
				setIsFullLoading(false);
				await markUploadSuccess({ shareIds: Object.values(shareIds || {}) });
				navigate(`/recent-file`);
			}
			
        } catch (err) {
            logger.error('Sequential upload failed', err);
            toast('error', err.message || 'Upload failed');
			await markUploadFail({ errorMessage: err?.message || 'Upload failed' });
        }
    }, [
        files,
        sendingEmails,
        note,
        isEncrypted,
        password,
        isLocked,
        unlockTime,
        expiration,
        uploadFile,
        toast,
        deleteAfterDownload,
        deleteAfterFirstView,
        maxAccesses,
        inactivityDays,
        autoExtend,
        autoExtendThreshold,
        autoExtendBy,
		requiredAccess,
        navigate,
		mergeingFileIds,
		uploadAndMergeToZip,
		isFullLoading,
		setIsFullLoading,
		markUploadSuccess,
		markUploadFail
    ]);
	
    useEffect(()=>{
        if(user){
            fetchRecentFiles?.();
        }
    },[user])
	const totalProgress = (() => {
        if (!files || files.length === 0) return 0;
        const ids = files.map(f => f.id);
        if (typeof getFileProgress === 'function') {
            const values = ids.map(id => Number(getFileProgress(id) || 0)).filter(v => Number.isFinite(v));
            if (values.length === 0) return 0;
            return Math.round(values.reduce((s, v) => s + v, 0) / values.length);
        }
        return 0;
    })();

	

    return (
		<div className="bg-gray-50 dark:bg-gray-900 py-12">
			<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				{/* Header */}
				<header className="text-center mb-10">
					<SEOManager
					title={seoSettings?.UploadPageSeo?.title || "Upload Files - Openbeam"}
					description={
						seoSettings?.UploadPageSeo?.description ||
						"Upload files securely with Openbeam. Enjoy fast, encrypted, and reliable file transfers with full control over privacy and sharing options."
					}
					keywords={
						seoSettings?.UploadPageSeo?.keywords ||
						"upload files, secure file upload, encrypted file transfer, fast file sharing, private file uploads, Openbeam"
					}
					canonical={
						seoSettings?.UploadPageSeo?.cannonical || `${CLIENT_URL}/upload`
					}
					/>
					<h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 dark:text-white">
						Upload & Share Files
					</h1>
					<h3 className="mt-3 max-w-2xl mx-auto text-lg sm:text-xl text-gray-600 dark:text-gray-300">
						Securely share files with anyone, anywhere.
					</h3>
				</header>

				{/* Content Layout */}
				<div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
					{/* Upload Card */}
					<div className="lg:col-span-2">
						<Card className="h-full">
							<CardHeader>
								<CardTitle>Select Files</CardTitle>
							</CardHeader>
							<CardContent>
								<FileDropZone
									getRootProps={getRootProps}
									getInputProps={getInputProps}
									isDragActive={isDragActive}
									user={user}
									Setting={Setting}
								/>

								{files.length > 0 && (
									<SelectedFilesList
										files={files}
										isExpanded={isExpanded}
										toggleExpand={() => setIsExpanded(!isExpanded)}
										removeFile={removeFile}
										clearAllFiles={() => setFiles([])}
										shareIds={shareIds}
										disabledFiles={disabledFiles}
										onCrossRemove={handleCrossRemove}
										mergeTozipFileIds={mergeingFileIds}
										setMergeToZip={setMergeingFileIds}
									/>
								)}

								{/* Forms */}
								<div className="mt-8 space-y-6">
									
									{/* Message */}
									<div>
										<label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
											Add a Message (Optional)
										</label>
										<NotesForm onChangeNotes={(value) => setNote(value)} />
									</div>

									{/* Recipient */}
									<div>
										<label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
											Add Recipient Email (Optional)
										</label>
										<TagInputForm
											isEditing
											placeholder="Add the recipient email..."
											className="w-full rounded-md border-gray-300 dark:border-gray-600 shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:focus:ring-primary-500 dark:focus:border-primary-500"
											onChange={(value) => setSendingEmails(value)}
										/>
									</div>

									{/* Expiration */}
									<div>
										<label className="flex items-center text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
											<Clock className="h-4 w-4 mr-1" />
											Set Expiration
										</label>
										<select
											value={expiration}
											onChange={(e) => setExpiration(e.target.value)}
											className="w-full border-2 border-dashed rounded-md border-gray-300 dark:border-gray-600 shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:focus:ring-primary-500 dark:focus:border-primary-500 dark:bg-gray-800 dark:text-white"
										>
											{Setting?.fileExpiresTime?.map((expire, index) => {
												let locked = expire?.requiredLogin && !user;
												return (
													<option
														disabled={locked}
														key={index}
														value={expire.value}
													>
														{expire.label} {locked && "🔒(Locked for Guest)"}
													</option>
												);
											})}
										</select>
									</div>

									{/* Advanced Settings */}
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
										requiredAccess={requiredAccess}
										setRequiredAccess={setRequiredAccess}
										handleSubmit={handleSubmit}
										uploading={uploading || isFullLoading}
										files={files}
										progresses={progresses}
										totalProgress={totalProgress}
									/>
								</div>
							</CardContent>
						</Card>
					</div>

				{/* Recent Uploads */}
				<div className="lg:col-span-1">
					<RecentUploadsCard RecentUploads={RecentUploads} />
				</div>
			</div>
		</div>
	</div>
	);
};

const RecentUploadsCard = ({RecentUploads}) => {
	const dispatch = useDispatch();
	const {user} = useAuth();
	const {toast} = useToast();
	const [selectedFiles,setSelectedFiles] = useState([]);
	const HandleDeletFiles = useCallback(() => {
		if(selectedFiles.length === 0) return;
		if(user){
			if(selectedFiles.length > 1){
				dispatch(deleteBulk(selectedFiles))
			}else{
				dispatch(deleteUploads(selectedFiles[0]))
			}
		}else{
			if(selectedFiles.length > 1){
				dispatch(deleteUploadUniqueBulk(selectedFiles))
			}else{
				dispatch(deleteUploadUnique(selectedFiles[0]))
			}
		}
		setSelectedFiles([])
	}, [dispatch,selectedFiles]);
	
	const handleSelectFile = (id)=>{
		if(selectedFiles.includes(id)){
			setSelectedFiles(selectedFiles.filter(fileId => fileId !== id));
		}else{
			setSelectedFiles([...selectedFiles, id]);
		}
	}

	const handleCopy = useCallback((fileId) => {
		const shareUrl = `${CLIENT_URL}/share/${fileId}`;
		dispatch(setShareFile(fileId));
		window.open(shareUrl, '_blank');
	}, [dispatch, toast]);

	return (
		<Card className="shadow-md rounded-2xl border border-gray-200 dark:border-gray-700">
			<CardHeader className="pb-2 flex flex-row">
				<CardTitle>Recent Uploads ({RecentUploads?.length || 0})</CardTitle>
				<Button
					variant="danger"
					size="sm"
					className={`ml-2 rounded-lg ${selectedFiles.length <= 0 ? 'opacity-0 cursor-not-allowed' : ''}`}
					onClick={HandleDeletFiles}
				>
					<Trash color='red' className="h-4 w-4 mr-1" />
					<span>Delete Selected</span>
				</Button>
			</CardHeader>
			<CardContent
				className={"overflow-y-auto max-h-[1150px]"}
			
			>
				{RecentUploads?.length > 0 ? (
					<div className='space-y-4'>
						{RecentUploads.map((activity, index) => (
							<RecentUploadsWithActions 
								key={activity._id || index} 
								file={activity}
								index={index} 
								selectedFiles={selectedFiles}
								onCopy={handleCopy}
								onSelect={handleSelectFile}
							/>
						))}

					</div>
				):(
					<div className="py-8 text-center text-gray-500 dark:text-gray-400">
                        No Recent Uploads found.
					</div>
				)} 
			</CardContent>
		</Card>
	);
}