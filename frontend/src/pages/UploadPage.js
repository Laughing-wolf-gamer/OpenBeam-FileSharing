import { useState, useCallback, useEffect, useMemo, lazy, Suspense, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import { useDispatch } from 'react-redux';

import { Clock } from 'lucide-react';
import { FolderOpen, Share2 } from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastingContext';
import { useSettings } from '../contexts/SettingContext';
import { useUploading } from '../contexts/UploadingContext';
import { generateRandomPassword } from '../utils/fileUtils';
import { CLIENT_URL, formatBytes, generateId, getExpiresTime } from '../config';
import { mergeFileToZip, mergeFileToZipUniqueId } from '../store-slice/upload-slice';
import { useData } from '../contexts/DataContext';
import SEOManager from '../hooks/SEOManager';
import logger from '../utils/logger.utils';
import UploadLoadingOverlay from '../components/layouts/UploadLoadingOverlay';
import UploadTotalsBar from '../components/layouts/UploadTotalsBar';
import ResumeUploadBanner from '../components/layouts/ResumeUploadBanner';
import '../styles/scrollbar.css';
import { isBrowser } from '../utils/browser';

const FileDropZone = lazy(() => import('../components/layouts/FileDropZone'));
const SelectedFilesList = lazy(() => import('../components/layouts/SelectedFilesList'));
const NotesForm = lazy(() => import('../components/layouts/NotesForm'));
const TagInputForm = lazy(() => import('../components/layouts/TagInputForm'));

const RecentFilesUploadsCardView = lazy(() =>import('../components/layouts/RecentFilesUploadsCardView').then(m => ({ default: m.RecentFilesUploadsCardView })));
const AdvanceSettings = lazy(() => import('../components/layouts/AdvanceSettings'));


const MERGE_NS = 'ob:merge:v1';
// New: persist upload form settings tied to resume state
const FORM_NS = 'ob:upload-form:v1';
const RESUME_NS = 'ob:resume:v1';

const readMerge = () => {
	try { return JSON.parse(localStorage.getItem(MERGE_NS) || '{"fileIds":[],"name":""}'); }
	catch { return { fileIds: [], name: '' }; }
};
const saveMerge = (data) => {
  	try { localStorage.setItem(MERGE_NS, JSON.stringify(data)); } catch {}
};
const clearMerge = () => {
  	try { localStorage.removeItem(MERGE_NS); } catch {}
};


const readForm = () => {
	try { return JSON.parse(localStorage.getItem(FORM_NS) || '{}'); }
	catch { return {}; }
};
const saveForm = (data) => {
  	try { localStorage.setItem(FORM_NS, JSON.stringify(data)); } catch {}
};
const clearForm = () => {
  	try { localStorage.removeItem(FORM_NS); } catch {}
};
const hasResumePending = () => {
	try {
		const idx = JSON.parse(localStorage.getItem(RESUME_NS) || '{"byId":{}}');
		return idx && idx.byId && Object.keys(idx.byId).length > 0;
	} catch {
		return false;
	}
};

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
		createUploadAttempt,
		markUploadSuccess,
		markUploadFail,
		runAsUploading,
	} = useUploading();

    const { Setting } = useSettings();
    const { user } = useAuth();
    const { toast } = useToast();
	
    const navigate = useNavigate();
	const dispatch = useDispatch();
	const didToastOverLimitRef = useRef(false);
	const[isFullLoading,setIsFullLoading] = useState(false);
    const [files, setFiles] = useState([]);
    const [disabledFiles, setDisabledFiles] = useState([]);
    const [shareIds, setShareIds] = useState({});
    const [note, setNote] = useState('');
	const [mergeingFileIds, setMergeingFileIds] = useState([]);
    const [sendingEmails, setSendingEmails] = useState([]);
    const [isExpanded, setIsExpanded] = useState(true);
    const [expiration, setExpiration] = useState(user?.fileSettings?.defaultExpiry || '60m');
    const [maxUploadingSize, setMaxUploadingSize] = useState(50);
    const [isLocked, setIsLocked] = useState(false);
    const [unlockTime, setUnlockTime] = useState('');
    const [isEncrypted, setIsEncrypted] = useState(false);
    const [password, setPassword] = useState('');
    const [deleteAfterDownload, setDeleteAfterDownload] = useState(false);
    const [deleteAfterFirstView, setDeleteAfterFirstView] = useState(false);
    const [maxAccesses, setMaxAccesses] = useState('');
    const [inactivityDays, setInactivityDays] = useState('');
    const [requiredAccess, setRequiredAccess] = useState(false);
    const [autoExtend, setAutoExtend] = useState(false);
    const [autoExtendThreshold, setAutoExtendThreshold] = useState(5);
    const [autoExtendBy, setAutoExtendBy] = useState('1d');
	const[mergeFileNames,setMergeFileNames] = useState("");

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

			// Also restore merge selection if present
			const mergeState = readMerge();
			if (Array.isArray(mergeState.fileIds) && mergeState.fileIds.length > 0) {
				setMergeingFileIds(mergeState.fileIds);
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
		mergeingFileIds,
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
		mergeingFileIds,
		mergeFileNames,
	]);

	// React when resume entries are discarded or changed (from banner)
	useEffect(() => {
		if(!isBrowser) return;
		const onResumeChanged = () => {
			if (!hasResumePending()) {
				// No resumable uploads → discard saved data and reset form to defaults
				clearForm();
				clearMerge();

				setMergeingFileIds([]);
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
		setMergeingFileIds(state.fileIds);
		}
		if (state.name) setMergeFileNames(state.name);
	}, []);

	// Persist merge selection
	useEffect(() => {
		saveMerge({ fileIds: mergeingFileIds, name: mergeFileNames });
	}, [mergeingFileIds, mergeFileNames]);

    const onDrop = useCallback((acceptedFiles) => {
        const newFiles = acceptedFiles.map(f => Object.assign(f, { id: generateId() }));
        setFiles(prev => [...prev, ...newFiles]);
    }, []);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop });

    useEffect(() => {
        setMaxUploadingSize(user ? (Setting?.maximumUploadSizeRegistered ?? 1) : (Setting?.maximumUploadSizeOffline ?? 1));
    }, [Setting, user]);
	

    const isFileUploading = useCallback((id) => {
        return uploading && progresses && progresses[id] && progresses[id].status === 'uploading';
    }, [uploading, progresses]);

    const removeFile = useCallback((id) => {
        if (isFileUploading(id)) {
            setDisabledFiles(prev => [...prev, id]);
            return;
        }
        setFiles(f => f.filter(x => x.id !== id));
    }, [isFileUploading,setDisabledFiles,setFiles]);

    const handleCrossRemove = useCallback((id) => {
        setFiles(f => f.filter(x => x.id !== id));
        setDisabledFiles(prev => prev.filter(fid => fid !== id));
    }, [setFiles, setDisabledFiles]);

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
			toast('warning', 'Please select at least 2 files to merge.');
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
		// Emails
		const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
		if (!sendingEmails.every(e => emailRegex.test(e))) {
			toast('error', 'Invalid email addresses');
			return;
		}
		try {
			const mergingData = {
				fileIds: mergeingFileIds,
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
			setMergeingFileIds([]);
			setMergeFileNames('');
			clearMerge(); // clear persisted merge session on success
			navigate(`/recent-file`);
		}
	},[
		dispatch,
		mergeingFileIds,
		mergeFileNames,
		navigate,
		files,
		isLocked,
		unlockTime,
		expiration,
		sendingEmails,
		toast,
		user,
		setMergeingFileIds,
		markUploadSuccess,
		runAsUploading
	])

    const handleSubmit = useCallback(async (guestEmail,extra = {}) => {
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

        // Emails
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!sendingEmails.every(e => emailRegex.test(e))) {
            toast('error', 'Invalid email addresses');
            return;
        }
		setIsFullLoading(true);
        try {
			try {
				createUploadAttempt({
					userId: user?._id,
					guestEmail,
					recipientEmails: sendingEmails,
					files,
					note,
					zipMerged: (mergeingFileIds?.length || 0) > 1,
				});
			} catch (error) {
				logger.error('Failed to create upload attempt', error);
			}
            if (files.length === 1) {
                const tempId = files[0].id;
                const id = files[0].id; // generateId();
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
                    requiredAccess: user ? requiredAccess : false,
                    // customLink: extra?.customLink || ''
                };
                
                const { fileUrl, fileId } = await uploadFile(shareDetails) || {};
                if (fileUrl) {
					setShareIds(prev => ({ ...prev, [tempId]: id }));
					setIsFullLoading(false);
					markUploadSuccess({ shareIds: Object.values(shareIds || {}) });
					navigate(`/share/${fileId || id}`);
				}
				return;
            }
            const uploadedIds = [];
            for (let i = 0; i < files.length; i++) {
				const f = files[i];
				const tempId = f.id;
				const id = files[i].id;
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
					requiredAccess: user ? requiredAccess : false,
					willMergeZip: Array.isArray(mergeingFileIds) && mergeingFileIds.includes(id),
				};
				
				const { fileUrl, fileId: returnedId } = await uploadFile(shareDetails) || {};
				if (fileUrl) {
					const finalId = returnedId || id;
					uploadedIds.push(finalId);
					setShareIds(prev => ({ ...prev, [tempId]: finalId }));
					// Persist progress for pending merge across reloads
						if (Array.isArray(mergeingFileIds) && mergeingFileIds.includes(finalId)) {
							const state = readMerge();
							const uploaded = new Set([...(state.uploaded || []), finalId]);
							saveMerge({ fileIds: mergeingFileIds, name: mergeFileNames, uploaded: Array.from(uploaded) });
						}
						} else {
							break;
						}
				}
			if(mergeingFileIds.length > 0){
				// Check whether all selected files have been uploaded, using persisted progress
				const state = readMerge();
				const uploadedSet = new Set(state.uploaded || uploadedIds);
				const allReady = mergeingFileIds.every(fid => uploadedSet.has(fid));
				if (!allReady) {
					// Keep session so user can resume later
					toast('info', 'ZIP merge pending. Upload remaining selected files to finish.');
					setIsFullLoading(false);
					return;
				}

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
					requiredAccess: user ? requiredAccess : false,
				})
			}else{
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
		Setting
    ]);
	const totalProgress = useMemo(() => {
		if (!files || files.length === 0) return 0;
		const ids = files.map(f => f.id);
		if (typeof getFileProgress === 'function') {
			const values = ids
			.map(id => Number(getFileProgress(id) || 0))
			.filter(v => Number.isFinite(v));
			if (values.length === 0) return 0;
			return Math.round(values.reduce((s, v) => s + v, 0) / values.length);
		}
		return 0;
	}, [files, getFileProgress, progresses]);
	
    const totalBytes = useMemo(() => files.reduce((s, f) => s + (f?.size || 0), 0), [files]);
    const maxBytes = useMemo(() => Math.max(0, (maxUploadingSize || 0) * 1024 * 1024 * 1024), [maxUploadingSize]);
	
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

				{/* Quick Navigation */}
				<div className="mb-8">
					<Card>
						<CardHeader>
							<CardTitle>Quick navigation</CardTitle>
						</CardHeader>
						<CardContent>
							<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
								<button
									type="button"
									onClick={() => navigate('/folder-upload')}
									className="group flex items-center gap-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 hover:border-primary-500 hover:shadow-md transition"
									aria-label="Go to Folders"
								>
									<span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-100 text-primary-600 group-hover:bg-primary-600 group-hover:text-white transition">
										<FolderOpen className="h-5 w-5" />
									</span>
									<div className="text-left">
										<div className="font-semibold text-gray-900 dark:text-white">Folders</div>
										<div className="text-xs text-gray-500 dark:text-gray-400">Browse and manage your folders</div>
									</div>
								</button>
								<button
									type="button"
									onClick={() => navigate('/live-share')}
									className="group flex items-center gap-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 hover:border-primary-500 hover:shadow-md transition"
									aria-label="Go to Live Share"
								>
									<span className="flex h-10 w-10 items-center justify-center rounded-lg bg-pink-100 text-blue-600 group-hover:bg-green-600 group-hover:text-white transition">
										<Share2 className="h-5 w-5" />
									</span>
									<div className="text-left">
										<div className="font-semibold text-gray-900 dark:text-white">Real‑time Share</div>
										<div className="text-xs text-gray-500 dark:text-gray-400">Create a live sharing room</div>
									</div>
								</button>
							</div>
						</CardContent>
					</Card>
				</div>

                {/* Content Layout */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Upload Card */}
                    <div className="lg:col-span-2">
                        <Card className="h-full">
                            <CardHeader>
                                <CardTitle>Select Files</CardTitle>
                            </CardHeader>
                            <CardContent className="relative">
                                <UploadLoadingOverlay
                                    uploading={uploading}
                                    isFullLoading={isFullLoading}
                                    totalProgress={totalProgress}
                                />
                                <Suspense fallback={<div className="h-40 w-full rounded-xl border-2 border-dashed border-gray-300 dark:border-gray-700 animate-pulse" />}>
                                    <FileDropZone
                                        getRootProps={getRootProps}
                                        getInputProps={getInputProps}
                                        isDragActive={isDragActive}
                                        user={user}
                                        Setting={Setting}
                                        maximumUploadSize={`${user
                                            ? (Setting?.maximumUploadSizeRegistered ?? 1)
                                            : (Setting?.maximumUploadSizeOffline ?? 1)} GB`}
                                    />
                                </Suspense>
								<ResumeUploadBanner
									onResume={(file, fileId) => {
										// Re-add with the stored resumable id so uploadFile can resume.
										const withId = Object.assign(file, { id: fileId });
										setFiles(prev => [...prev, withId]);
									}}
								/>
                                {/* Totals & Limit summary */}
                                <UploadTotalsBar
                                    filesCount={files.length}
                                    totalBytes={totalBytes}
                                    maxBytes={maxBytes}
                                    barBaseColor="emerald"
                                />
								{files.length > 0 && (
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
											clearAllFiles={() => setFiles([])}
											shareIds={shareIds}
											disabledFiles={disabledFiles}
											onCrossRemove={handleCrossRemove}
											mergeTozipFileIds={mergeingFileIds}
											setMergeToZip={setMergeingFileIds}
										/>
									</Suspense>
								)}
								{Array.isArray(mergeingFileIds) && mergeingFileIds.length > 0 && (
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

								{/* Forms */}
								<div className="mt-8 space-y-6">
									{/* Message */}
									<div>
										<label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
											Add a Message (Optional)
										</label>
										<Suspense fallback={<div className="h-24 rounded-md bg-gray-100 dark:bg-gray-800 animate-pulse" />}>
										  	<NotesForm onChangeNotes={(value) => setNote(value)} />
										</Suspense>
									</div>

									{/* Recipient */}
									<div>
										<label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
											Add Recipient Email (Optional)
										</label>
										<Suspense fallback={<div className="h-10 rounded-md bg-gray-100 dark:bg-gray-800 animate-pulse" />}>
											<TagInputForm
												isEditing
												placeholder="Add the recipient email..."
												className="w-full rounded-md border-gray-300 dark:border-gray-600 shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:focus:ring-primary-500 dark:focus:border-primary-500"
												onChange={(value) => setSendingEmails(value)}
											/>
										</Suspense>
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
														{expire.label} {locked && "(Locked for Guest)"}
													</option>
												);
											})}
										</select>
									</div>

									{/* Advanced Settings */}
									<Suspense
										fallback={
											<div className="rounded-xl border border-gray-200 dark:border-gray-700 p-4">
											<div className="h-5 w-48 bg-gray-200 dark:bg-gray-800 rounded mb-3" />
												<div className="space-y-2">
													{[...Array(5)].map((_, i) => (
														<div key={i} className="h-9 bg-gray-100 dark:bg-gray-800 rounded" />
													))}
												</div>
											</div>
										}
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
											requiredAccess={requiredAccess}
											setRequiredAccess={setRequiredAccess}
											handleSubmit={handleSubmit}
											uploading={uploading || isFullLoading}
											files={files}
											progresses={progresses}
											totalProgress={totalProgress}
										/>
									</Suspense>
								</div>
							</CardContent>
						</Card>
					</div>
					

					{/* Recent Uploads */}
					<div className="lg:col-span-1">
						<Suspense
							fallback={
								<div className="rounded-2xl border border-gray-200 dark:border-gray-700 shadow-md p-4">
									<div className="h-5 w-40 bg-gray-200 dark:bg-gray-800 rounded mb-4" />
									<div className="space-y-3">
										{[...Array(6)].map((_, i) => (
											<div key={i} className="h-14 bg-gray-100 dark:bg-gray-800 rounded-lg animate-pulse" />
										))}
									</div>
								</div>
							}
						>
							<RecentFilesUploadsCardView RecentUploads={RecentUploads} />
						</Suspense>
					</div>
				</div>
			</div>
			
		</div>
	);
};


