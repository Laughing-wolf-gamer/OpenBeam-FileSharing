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
import ResumeUploadBanner from './ResumeUploadBanner';
import { isBrowser } from '../../utils/browser';

const SimpleFileUploader = () => {
    const {
		uploadFile,
		uploading,
		progresses,
		getFileProgress,
		createUploadAttempt,
		markUploadSuccess,
		markUploadFail,
		runAsUploading, // use helper to mark merge as uploading
	} = useUploading();
    
    
 
    const { Setting } = useSettings();
    const { user } = useAuth();
    const { toast } = useToast();
    const navigate = useNavigate();
    
	// ==== Persisted Merge + Form (same as UploadPage) ====
	const MERGE_NS = 'ob:merge:v1';
	const readMerge = () => {
		try { return JSON.parse(localStorage.getItem(MERGE_NS) || '{"fileIds":[],"name":""}'); }
		catch { return { fileIds: [], name: '' }; }
	};
	const saveMerge = (data) => { try { localStorage.setItem(MERGE_NS, JSON.stringify(data)); } catch {} };
	const clearMerge = () => { try { localStorage.removeItem(MERGE_NS); } catch {} };
	
	const FORM_NS = 'ob:upload-form:v1';
	const RESUME_NS = 'ob:resume:v1';
	const readForm = () => { try { return JSON.parse(localStorage.getItem(FORM_NS) || '{}'); } catch { return {}; } };
	const saveForm = (data) => { try { localStorage.setItem(FORM_NS, JSON.stringify(data)); } catch {} };
	const clearForm = () => { try { localStorage.removeItem(FORM_NS); } catch {} };
	const hasResumePending = () => {
		try {
			const idx = JSON.parse(localStorage.getItem(RESUME_NS) || '{"byId":{}}');
			return idx && idx.byId && Object.keys(idx.byId).length > 0;
		} catch { return false; }
	};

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

    // Auto-fill form if any resumable uploads exist; else discard saved settings
    useEffect(() => {
        const pending = hasResumePending();
        if (pending) {
            const form = readForm();
            setNote(form.note ?? '');
            setSendingEmails(Array.isArray(form.sendingEmails) ? form.sendingEmails : []);
            setExpiration(form.expiration ?? (user?.fileSettings?.defaultExpiry || '60m'));
            setIsLocked(!!form.isLocked);
            setUnlockTime(form.unlockTime ?? '');
            setIsEncrypted(!!form.isEncrypted);
            setPassword(form.password ?? '');
            setDeleteAfterDownload(!!form.deleteAfterDownload);
            setDeleteAfterFirstView(!!form.deleteAfterFirstView);
            setMaxAccesses(form.maxAccesses ?? '');
            setInactivityDays(form.inactivityDays ?? '');
            setRequiredAccess(!!form.requiredAccess);
            setAutoExtend(!!form.autoExtend);
            setAutoExtendThreshold(
                Number.isFinite(Number(form.autoExtendThreshold)) ? Number(form.autoExtendThreshold) : 5
            );
            setAutoExtendBy(form.autoExtendBy ?? '1d');
            // Restore merge selection
            const mergeState = readMerge();
            if (Array.isArray(mergeState.fileIds) && mergeState.fileIds.length > 0) {
                setMergingFileIds(mergeState.fileIds);
            }
            if (mergeState.name) setMergeFileNames(mergeState.name);
        } else {
            clearForm();
            clearMerge();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Persist current form settings whenever they change
    useEffect(() => {
        saveForm({
            note,
            sendingEmails,
            expiration,
            isLocked,
            unlockTime,
            isEncrypted,
            password,
            deleteAfterDownload,
            deleteAfterFirstView,
            maxAccesses,
            inactivityDays,
            requiredAccess,
            autoExtend,
            autoExtendThreshold,
            autoExtendBy,
            mergingFileIds,
            mergeFileNames,
        });
    }, [
        note,
        sendingEmails,
        expiration,
        isLocked,
        unlockTime,
        isEncrypted,
        password,
        deleteAfterDownload,
        deleteAfterFirstView,
        maxAccesses,
        inactivityDays,
        requiredAccess,
        autoExtend,
        autoExtendThreshold,
        autoExtendBy,
        mergingFileIds,
        mergeFileNames,
    ]);

    // React when resume entries are discarded or changed (from banner)
    useEffect(() => {
		if(!isBrowser) return;
        const onResumeChanged = () => {
            if (!hasResumePending()) {
                clearForm();
                clearMerge();
                setMergingFileIds([]);
                setMergeFileNames('');
                setSendingEmails([]);
                setNote('');
                setIsLocked(false);
                setUnlockTime('');
                setIsEncrypted(false);
                setPassword('');
                setDeleteAfterDownload(false);
                setDeleteAfterFirstView(false);
                setMaxAccesses('');
                setInactivityDays('');
                setRequiredAccess(false);
                setAutoExtend(false);
                setAutoExtendThreshold(5);
                setAutoExtendBy('1d');
                setExpiration(user?.fileSettings?.defaultExpiry || '60m');
            }
        };
        window.addEventListener('resume:changed', onResumeChanged);
        return () => window.removeEventListener('resume:changed', onResumeChanged);
    }, [user]);

    // Restore pending ZIP merge selection after reload
    useEffect(() => {
        const state = readMerge();
        if (Array.isArray(state.fileIds) && state.fileIds.length > 0) {
            setMergingFileIds(state.fileIds);
        }
        if (state.name) setMergeFileNames(state.name);
    }, []);
    // Persist merge selection
    useEffect(() => {
        saveMerge({ fileIds: mergingFileIds, name: mergeFileNames });
    }, [mergingFileIds, mergeFileNames]);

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
        /* try {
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
        } */
		try {
            const mergingData = {
                fileIds: mergingFileIds,
                mergeFileName: mergeFileNames?.trim() || undefined,
                ...options,
            };
            if (user) {
                await runAsUploading(async () => {
                    return await dispatch(mergeFileToZip(mergingData)).unwrap();
                });
            } else {
                await runAsUploading(async () => {
                    return await dispatch(mergeFileToZipUniqueId(mergingData)).unwrap();
                });
            }
            markUploadSuccess({ shareIds: Object.values(shareIds || {}) });
        } catch (err) {
            logger.error('Zip upload failed', err);
            toast('error', err.message || 'Upload failed');
            markUploadFail({ errorMessage: err?.message || 'Upload failed' });
        } finally {
            setMergingFileIds([]);
            setMergeFileNames('');
            clearMerge(); // clear persisted merge session on success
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
		runAsUploading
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
                const { fileUrl, fileId } = await uploadFile(shareDetails) || {};
                if (fileUrl) {
                    setShareIds(prev => ({ ...prev, [tempId]: id }));
					setIsFullLoading(false);
					markUploadSuccess({ shareIds: Object.values(shareIds || {}) });
                   // Persist progress for pending merge
                   if (Array.isArray(mergingFileIds) && mergingFileIds.includes(fileId || id)) {
                       const state = readMerge();
                       const uploaded = new Set([...(state.uploaded || []), (fileId || id)]);
                       saveMerge({ fileIds: mergingFileIds, name: mergeFileNames, uploaded: Array.from(uploaded) });
                   }
                    navigate(`/share/${fileId || id}`);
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
                const { fileUrl, fileId: returnedId } = await uploadFile(shareDetails) || {};
                if (fileUrl) {
                    const finalId = returnedId || id;
                    uploadedIds.push(finalId);
                    setShareIds(prev => ({ ...prev, [tempId]: finalId }));
                   // Persist progress for pending merge across reloads
                   if (Array.isArray(mergingFileIds) && mergingFileIds.includes(finalId)) {
                       const state = readMerge();
                       const uploaded = new Set([...(state.uploaded || []), finalId]);
                       saveMerge({ fileIds: mergingFileIds, name: mergeFileNames, uploaded: Array.from(uploaded) });
                   }
                } else break;
            }
           // If user selected files to merge, proceed only when all are uploaded
           if (mergingFileIds.length > 0) {
               const state = readMerge();
               const uploadedSet = new Set(state.uploaded || uploadedIds);
               const allReady = mergingFileIds.every(fid => uploadedSet.has(fid));
               if (!allReady) {
                   toast('info', 'ZIP merge pending. Upload remaining selected files to finish.');
                   setIsFullLoading(false);
                   return;
               }
               await uploadAndMergeToZip({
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
               });
           } else {
               setIsFullLoading(false);
               markUploadSuccess({ shareIds: Object.values(shareIds || {}) });
               navigate(`/recent-file`);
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
		Setting,
       mergeFileNames,
       requiredAccess,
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
        <div className='rounded-xl relative border border-separate p-4 max-w-3xl mx-auto bg-white dark:bg-gray-800 overflow-visible'>
			{/* Stable height wrapper (was min-h-min) */}
			<div className="w-full overflow-y-auto max-h-[60vh] overflow-auto custom-scroll">
				{/* Always show resume banner above content */}
				<div className="mb-4">
					<ResumeUploadBanner
						onResume={(file, fileId) => {
							const withId = Object.assign(file, { id: fileId });
							setFiles(prev => [...prev, withId]);
						}}
					/>
				</div>
				<AnimatePresence mode="wait">
						{files.length === 0 ? (
							<motion.div
								key="dropzone"
								initial={{ opacity: 0 }}
								animate={{ opacity: 1 }}
								exit={{ opacity: 0 }}
								transition={{ duration: 0.25 }}
							className="h-full w-full md:w-auto flex flex-col gap-4"
							>
								<FileDropZone
									className='rounded-2xl flex-1'
									getRootProps={getRootProps}
									getInputProps={getInputProps}
									isDragActive={isDragActive}
									user={user}
									Setting={Setting}
									maximumUploadSize={`${user
												? (Setting?.maximumUploadSizeRegistered ?? 1)
												: (Setting?.maximumUploadSizeOffline ?? 1)} GB`}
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
								<div className="flex-1 overflow-auto pr-1 max-h-[60vh] overflow-y-auto custom-scroll">
									<UploadTotalsBar
										filesCount={files.length}
										totalBytes={totalBytes}
										maxBytes={maxBytes}
										barBaseColor="emerald"
									/>
									{
									files.length > 0 && (
										<Suspense
											fallback={
												<div className="mt-4 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
													<div className="h-5 w-40 bg-gray-200 dark:bg-gray-800 rounded mb-3" />
													<div className="space-y-2">
														{[...Array(3)].map((_, i) => (
															<div key={i} className="h-10 bg-gray-100 dark:bg-gray-800 rounded" />
														))}
													</div>
												</div>
											}
										>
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
										</Suspense>
									)
								}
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