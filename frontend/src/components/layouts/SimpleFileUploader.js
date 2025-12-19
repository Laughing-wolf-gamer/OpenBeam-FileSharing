import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useUploading } from '../../contexts/UploadingContext';
import { useSettings } from '../../contexts/SettingContext';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastingContext';
import { useNavigate } from 'react-router-dom';
import { Clock, ChevronLeft } from 'lucide-react';
import SelectedFilesList from './SelectedFilesList';
import FileDropZone from './FileDropZone';
import { formatBytes, generateId, getExpiresTime } from '../../config';
import { useDropzone } from 'react-dropzone';
import { generateRandomPassword } from '../../utils/fileUtils';
import logger from '../../utils/logger.utils';
import { Button } from '../ui/Button';
import AdvanceSettings from './AdvanceSettings';
import { AnimatePresence, motion } from 'framer-motion';
import { useDispatch } from 'react-redux';
import { mergeFileToZip, mergeFileToZipUniqueId } from '../../store-slice/upload-slice';
import TagInputForm from './TagInputForm';
import UploadLoadingOverlay from './UploadLoadingOverlay';
import NotesForm from './NotesForm';
import UploadTotalsBar from './UploadTotalsBar';

const SimpleFileUploader = () => {
    const {
		uploadFile,
		uploading,
		progresses,
		getFileProgress,
		createUploadAttempt,
		markUploadSuccess,
		markUploadFail,
	} = useUploading();
    
    
 
    const { Setting } = useSettings();
    const { user } = useAuth();
    const { toast } = useToast();
    const navigate = useNavigate();
    
	// Local state
	const[isFullLoading,setIsFullLoading] = useState(false);
	const [note, setNote] = useState('');
    const [files, setFiles] = useState([]);
    const [shareIds, setShareIds] = useState({});
    const [mergingFileIds, setMergingFileIds] = useState([]);
    const [sendingEmails, setSendingEmails] = useState([]);
	const[mergeFileNames,setMergeFileNames] = useState("");
    const [isExpanded, setIsExpanded] = useState(true);
    const [expiration, setExpiration] = useState(user?.fileSettings?.defaultExpiry || '60m');
    const [maxUploadingSize, setMaxUploadingSize] = useState(50);
    const [isLocked, setIsLocked] = useState(false);
    const [unlockTime, setUnlockTime] = useState('');
    const [isEncrypted, setIsEncrypted] = useState(false);
    const [password, setPassword] = useState('');
    // Smart Expiry & Ephemeral
    const [deleteAfterDownload, setDeleteAfterDownload] = useState(false);
    const [deleteAfterFirstView, setDeleteAfterFirstView] = useState(false);
    const [maxAccesses, setMaxAccesses] = useState('');
    const [inactivityDays, setInactivityDays] = useState('');
    const [autoExtend, setAutoExtend] = useState(false);
    const [autoExtendThreshold, setAutoExtendThreshold] = useState(5);
    const [autoExtendBy, setAutoExtendBy] = useState('1d');
    const [requiredAccess, setRequiredAccess] = useState(false);
    const dispatch = useDispatch();
    // Dropzone
    const onDrop = useCallback((acceptedFiles) => {
        const newFiles = acceptedFiles.map(f => Object.assign(f, { id: generateId() }));
        setFiles(prev => [...prev, ...newFiles]);
    }, []);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop });

    useEffect(() => {
        setMaxUploadingSize(user ? (Setting?.maximumUploadSizeRegistered ?? 1) : (Setting?.maximumUploadSizeOffline ?? 1));
		setExpiration(user?.fileSettings?.defaultExpiry || '60m');
    }, [Setting, user]);

    const removeFile = useCallback((id) => setFiles(f => f.filter(x => x.id !== id)), []);

    const toggleEncryption = useCallback(() => {
        setIsEncrypted(prev => {
            if (!prev && !password) setPassword(generateRandomPassword());
            return !prev;
        });
    }, [generateRandomPassword,password]);

    const uploadAndMergeToZip = useCallback(async (options) => {
        toast('info', 'Merging files to zip and uploading. Please wait...');
        if (!Array.isArray(mergingFileIds) || mergingFileIds.length < 2) {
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
				logger.error('Expiration time must be later than the unlock time for merging zip upload');
                return;
            }
        }
        // Emails
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!sendingEmails.every(e => emailRegex.test(e))) {
            toast('error', 'Invalid email addresses');
			logger.error('Invalid email addresses for merging zip upload', sendingEmails);
            return;
        }
        try {
			const mergingData = {
				fileIds: mergingFileIds,
				// send the optional zip file name
				mergeFileName: mergeFileNames?.trim() || undefined,
				...options,
			};
            if(user){
				logger.error('Zip upload and merge successful');
                await dispatch(mergeFileToZip(mergingData)).unwrap();
            }else{
                await dispatch(mergeFileToZipUniqueId(mergingData)).unwrap();
            }
			markUploadSuccess({ shareIds: Object.values(shareIds || {}) });
        } catch (err) {
            logger.error('Zip upload failed', err);
            toast('error', err.message || 'Upload failed');
			markUploadFail({ errorMessage: err?.message || 'Upload failed' });
        }finally{
            setMergingFileIds([]);
            navigate(`/recent-file`);
        }
    },[
		note,
        dispatch,
        mergingFileIds,
        navigate,
        files,
        isLocked,
        unlockTime,
        expiration,
        sendingEmails,
        toast,
        user,
        setMergingFileIds,
        mergeFileNames,
    ])
    const handleSubmit = useCallback(async (guestEmail) => {
		if (Setting?.maintainanceMode?.isInMaintainance) {
			toast("warning", "Uploads are disabled during maintenance. Sorry for the inconvenience.");
			return;
		}
        if (!files.length) return;

        if (isLocked && unlockTime) {
            const unlockDate = new Date(unlockTime);
            const expiresAt = getExpiresTime(expiration);
            if (expiresAt.getTime() <= unlockDate.getTime()) {
                toast('error', 'Expiration time must be later than the unlock time.');
                return;
            }
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!sendingEmails.every(e => emailRegex.test(e))) {
            toast('error', 'Invalid email addresses');
            return;
        }

        toast('info', files.length > 1 ? 'Uploading files sequentially...' : 'Uploading file...');
		setIsFullLoading(true);
        try {
			createUploadAttempt({
				userId: user?._id,
				guestEmail,
				recipientEmails: sendingEmails,
				files,
				note: note.trim(),
				zipMerged: (mergingFileIds?.length || 0) > 1,
			});
            if (files.length === 1) {
                const tempId = files[0].id;
                const id = files[0].id;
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
                    encrypted: isEncrypted,
                    password: isEncrypted ? password : '',
                    isLocked,
                    unlockTime: isLocked ? unlockTime : null,
                    deleteAfterDownload,
                    deleteAfterFirstView,
                    maxAccesses: maxAccesses ? parseInt(maxAccesses,10) : null,
                    inactivityDays: inactivityDays ? parseInt(inactivityDays,10) : null,
                    autoExtend,
                    autoExtendThreshold: autoExtend ? parseInt(autoExtendThreshold,10) : null,
                    autoExtendBy: autoExtend ? autoExtendBy : null,
                };
                
                const { fileUrl } = await uploadFile(shareDetails) || {};
                if (fileUrl) {
                    setShareIds(prev => ({ ...prev, [tempId]: id }));
					setIsFullLoading(false);
					markUploadSuccess({ shareIds: Object.values(shareIds || {}) });
                    navigate(`/share/${id}`);
                }
                return;
            }
            const uploadedIds = [];
            for (let i = 0; i < files.length; i++) {
                const f = files[i];
                const tempId = f.id;
                const id = f.id;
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
                    encrypted: isEncrypted,
                    password: isEncrypted ? password : '',
                    isLocked,
                    unlockTime: isLocked ? unlockTime : null,
                    deleteAfterDownload,
                    deleteAfterFirstView,
                    maxAccesses: maxAccesses ? parseInt(maxAccesses,10) : null,
                    inactivityDays: inactivityDays ? parseInt(inactivityDays,10) : null,
                    autoExtend,
                    autoExtendThreshold: autoExtend ? parseInt(autoExtendThreshold,10) : null,
                    autoExtendBy: autoExtend ? autoExtendBy : null,
					willMergeZip: Array.isArray(mergingFileIds) && mergingFileIds.includes(id),
                };
                
                const { fileUrl } = await uploadFile(shareDetails) || {};
                if (fileUrl) {
                    uploadedIds.push(id);
                    setShareIds(prev => ({ ...prev, [tempId]: id }));
                } else break;
            }
				if (uploadedIds.length) {
					if(mergingFileIds.length > 1){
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
						markUploadSuccess({ shareIds: Object.values(shareIds || {}) });
						navigate(`/recent-file`);
					}
				}
		} catch (err) {
			logger.error('Sequential upload failed', err);
			toast('error', err.message || 'Upload failed');
			markUploadFail({ errorMessage: err?.message || 'Upload failed' });
		}
	}, [
		files,
		note,
		sendingEmails,
		isEncrypted,
		password,
		isLocked,
		unlockTime,
		expiration,
		uploadFile,
		toast,
		navigate,
		deleteAfterDownload,
		deleteAfterFirstView,
		maxAccesses,
		inactivityDays,
		autoExtend,
		autoExtendThreshold,
		autoExtendBy,
		mergingFileIds,
		uploadAndMergeToZip,
		isFullLoading,
		setIsFullLoading,
		markUploadSuccess,
		markUploadFail,
		Setting
		
	]);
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

    // Totals and limit
    const totalBytes = useMemo(() => files.reduce((s, f) => s + (f?.size || 0), 0), [files]);
    const maxBytes = useMemo(() => Math.max(0, (maxUploadingSize || 0) * 1024 * 1024 * 1024), [maxUploadingSize]);
    const usedPct = useMemo(() => (maxBytes ? Math.min(100, Math.round((totalBytes / maxBytes) * 100)) : 0), [totalBytes, maxBytes]);
    const overByBytes = Math.max(0, totalBytes - maxBytes);

    // Toast if total size exceeds the max allowed bytes (only once per crossing)
    const didToastOverLimitRef = useRef(false);
    useEffect(() => {
        if (!maxBytes) return;
        const isOver = totalBytes > maxBytes;
        if (isOver && !didToastOverLimitRef.current) {
            toast('error', `Total selected size ${formatBytes(totalBytes)} exceeds limit ${formatBytes(maxBytes)}. Remove files to proceed.`);
            didToastOverLimitRef.current = true;
        } else if (!isOver && didToastOverLimitRef.current) {
            didToastOverLimitRef.current = false;
        }
    }, [totalBytes, maxBytes, toast]);

    return (
        <div className='rounded-xl relative border border-separate p-4 max-w-3xl mx-auto bg-white dark:bg-gray-800 overflow-hidden'>
            {/* Stable height wrapper (was min-h-min) */}
            <div className="min-h-fit w-full">
                <AnimatePresence mode="wait">
                    {files.length === 0 ? (
                        <motion.div
                            key="dropzone"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.25 }}
                            className="h-full w-full md:w-auto flex"
                        >
                            <FileDropZone
                                className='rounded-2xl flex-1'
                                getRootProps={getRootProps}
                                getInputProps={getInputProps}
                                isDragActive={isDragActive}
                                user={user}
                                Setting={Setting}
                            />
                        </motion.div>
                    ) : (
                        <motion.div
                            key="filedetails"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.25 }}
                            className="h-full flex flex-col"
                        >
                            <div className="mb-4 flex items-center">
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="flex items-center gap-2"
                                    onClick={() => setFiles([])}
                                >
                                    <ChevronLeft className="h-5 w-5" />
                                    <span>Back</span>
                                </Button>
                            </div>

                            <div className="flex-1 overflow-auto pr-1 max-h-[60vh] overflow-y-auto">
								{/* Totals & Limit summary */}
                                <div className="mt-4 rounded-lg border border-gray-200 dark:border-gray-700 bg-white/70 dark:bg-gray-900/40 p-3">
                                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                                        <div className="flex items-center gap-2">
                                            <span className="font-medium text-gray-800 dark:text-gray-200">
                                                Files: {files.length}
                                            </span>
                                        </div>
                                        <div className="text-gray-700 dark:text-gray-300">
                                            {formatBytes(totalBytes)} {maxBytes ? <> / <span className="font-medium">{formatBytes(maxBytes)}</span></> : null}
                                        </div>
                                    </div>
                                    {maxBytes > 0 && (
                                        <>
                                            <div className="mt-2 h-2 w-full rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
                                                <div
                                                    className={`h-full transition-all duration-300 ${usedPct >= 95 ? 'bg-red-500' : usedPct >= 80 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                                                    style={{ width: `${Math.min(100, usedPct)}%` }}
                                                />
                                            </div>
                                            {overByBytes > 0 && (
                                                <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                                                    Over limit by {formatBytes(overByBytes)}. Remove some files to proceed.
                                                </p>
                                            )}
                                        </>
                                    )}
                                </div>
                                <SelectedFilesList
                                    files={files}
                                    isExpanded={isExpanded}
                                    toggleExpand={() => setIsExpanded(!isExpanded)}
                                    removeFile={removeFile}
                                    clearAllFiles={() => (setFiles([]), setMergingFileIds([]))}
                                    shareIds={shareIds}
                                    mergeTozipFileIds={mergingFileIds}
                                    setMergeToZip={setMergingFileIds}
                                />
                                {/* Merge ZIP filename input (shown if there are selected files to zip) */}
                                {Array.isArray(mergingFileIds) && mergingFileIds.length > 0 && (
									<div className="mt-4">
										<label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
											ZIP file name (optional)
										</label>
										<input
											type="text"
											value={mergeFileNames}
											onChange={(e) => setMergeFileNames(e.target.value)}
											placeholder="e.g., project-assets.zip"
											className="w-full rounded-md border-gray-300 dark:border-gray-600 shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-800 dark:text-white"
										/>
										<p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
											Leave blank to use a default name. Avoid special characters.
										</p>
									</div>
                                )}

                                <div className="mt-6 space-y-4">
									<div>
										<label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
											Add a Message (Optional)
										</label>
										<Suspense fallback={<div className="h-24 rounded-md bg-gray-100 dark:bg-gray-800 animate-pulse" />}>
											<NotesForm onChangeNotes={(value) => setNote(value)} />
										</Suspense>
									</div>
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
                                    <div>
                                        <label className="flex items-center text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                            <Clock className="h-4 w-4 mr-1" />
                                            Set Expiration
                                        </label>
                                        <select
                                            value={expiration}
                                            onChange={(e) => setExpiration(e.target.value)}
                                            className="w-full border-dashed border-2 rounded-md border-gray-300 dark:border-gray-600 shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-800 dark:text-white"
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
                                    </div>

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
                                        files={files}
                                        uploading={uploading || isFullLoading}
                                        progresses={progresses}
										totalProgress={totalProgress}
                                     	handleSubmit={handleSubmit}
										uploadButtonClassName='sticky bottom-0 z-30'
                                 	/>
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
			<UploadLoadingOverlay
				uploading={uploading}
				isFullLoading={isFullLoading}
				totalProgress={totalProgress}
			/>
        </div>
    )
};

export default SimpleFileUploader;