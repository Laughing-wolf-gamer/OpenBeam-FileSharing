import { promptUploadSignIn } from '../../utils/uploadEvents';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useUploading } from '../../contexts/UploadingContext';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Clock, ChevronLeft } from 'lucide-react';
import { formatBytes, generateId, getExpiresTime, slugifyFileName } from '../../config';
import { useDropzone } from 'react-dropzone';
import { generateRandomPassword } from '../../utils/fileUtils';
import { Button } from '../ui/Button';
import { AnimatePresence, motion } from 'framer-motion';
import { useDispatch } from 'react-redux';
import { mergeFileToZip, mergeFileToZipUniqueId } from '../../store-slice/upload-slice';
import { isBrowser } from '../../utils/browser';
import { useToast } from '../../hooks/use-toast';
import { FaClock } from 'react-icons/fa';
import NotesSection from './NotesSection';
import SelectedFilesList from './SelectedFilesList';
import AdvanceSettings from './AdvanceSettings';
import TagInputForm from './TagInputForm';
import UploadTotalsBar from './UploadTotalsBar';
import ResumeUploadBanner from './ResumeUploadBanner';
import NotesForm from './NotesForm';
import UploadLoadingOverlay from './UploadLoadingOverlay';
import FileDropZone from './FileDropZone';
import logger from '../../utils/logger.utils';
import { useData } from '../../contexts/DataContext';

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



const SimpleFileUploader = () => {
    const {
		Elapsed, 
		Speed, 
		uploadFile,
		uploading,
		progresses,
		getFileProgress,
		createUploadAttempt,
		markUploadSuccess,
		markUploadFail,
		runAsUploading,
	} = useUploading();
    
    
 
    const { Setting } = useData();
    const { user } = useAuth();
    const { toast } = useToast();
    const navigate = useNavigate();
    
	
	const[isFullLoading,setIsFullLoading] = useState(false);
	const [note, setNote] = useState('');
    const [files, setFiles] = useState([]);
    const [shareIds, setShareIds] = useState({});
    const [mergingFileIds, setMergingFileIds] = useState([]);
    const [sendingEmails, setSendingEmails] = useState([]);
	const[mergeFileNames,setMergeFileNames] = useState("");
    const [isExpanded, setIsExpanded] = useState(true);
    const [expiration, setExpiration] = useState(Setting?.defaultExpiration);
    const [maxUploadingSize, setMaxUploadingSize] = useState(50);
    const [isLocked, setIsLocked] = useState(false);
    const [unlockTime, setUnlockTime] = useState('');
    const [isEncrypted, setIsEncrypted] = useState(false);
    const [password, setPassword] = useState('');
	
    const [deleteAfterDownload, setDeleteAfterDownload] = useState(false);
    const [maxAccesses, setMaxAccesses] = useState('');
    const [inactivityDays, setInactivityDays] = useState('');
    const [autoExtend, setAutoExtend] = useState(false);
    const [autoExtendThreshold, setAutoExtendThreshold] = useState(5);
    const [autoExtendBy, setAutoExtendBy] = useState('1d');
    const [requiredAccess, setRequiredAccess] = useState(false);
    const dispatch = useDispatch();
	const didToastFileLimitRef = useRef(false);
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
        return Math.max(0, estimatedBaseUploadTokenCost + premiumPerFileCost);
    }, [
        estimatedBaseUploadTokenCost,
        estimatedPremiumFeatureTokenCost,
        isPremiumUser,
        premiumFeatureCountEstimate,
        user,
    ]);
	
    useEffect(() => {
        const pending = hasResumePending();
        if (pending) {
            const form = readForm();
            setNote(form.note ?? '');
            setSendingEmails(Array.isArray(form.sendingEmails) ? form.sendingEmails : []);
            setExpiration(form.expiration ?? (Setting?.defaultExpiration || '60m'));
            setIsLocked(!!form.isLocked);
            setUnlockTime(form.unlockTime ?? '');
            setIsEncrypted(!!form.isEncrypted);
            setPassword(form.password ?? '');
            setDeleteAfterDownload(!!form.deleteAfterDownload);
            setMaxAccesses(form.maxAccesses ?? '');
            setInactivityDays(form.inactivityDays ?? '');
            setRequiredAccess(!!form.requiredAccess);
            setAutoExtend(!!form.autoExtend);
            setAutoExtendThreshold(
                Number.isFinite(Number(form.autoExtendThreshold)) ? Number(form.autoExtendThreshold) : 5
            );
            setAutoExtendBy(form.autoExtendBy ?? '1d');
            const mergeState = readMerge();
            if (Array.isArray(mergeState.fileIds) && mergeState.fileIds.length > 0) {
                setMergingFileIds(mergeState.fileIds);
            }
            if (mergeState.name) setMergeFileNames(mergeState.name);
        } else {
            clearForm();
            clearMerge();
        }
    }, [user]);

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
        maxAccesses,
        inactivityDays,
        requiredAccess,
        autoExtend,
        autoExtendThreshold,
        autoExtendBy,
        mergingFileIds,
        mergeFileNames,
    ]);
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
                setMaxAccesses('');
                setInactivityDays('');
                setRequiredAccess(false);
                setAutoExtend(false);
                setAutoExtendThreshold(5);
                setAutoExtendBy('1d');
                setExpiration(Setting?.defaultExpiration || '60m');
            }
        };
        window.addEventListener('resume:changed', onResumeChanged);
        return () => window.removeEventListener('resume:changed', onResumeChanged);
    }, [Setting?.defaultExpiration]);

    useEffect(() => {
        const state = readMerge();
        if (Array.isArray(state.fileIds) && state.fileIds.length > 0) {
            setMergingFileIds(state.fileIds);
        }
        if (state.name) setMergeFileNames(state.name);
    }, []);
    useEffect(() => {
        saveMerge({ fileIds: mergingFileIds, name: mergeFileNames });
    }, [mergingFileIds, mergeFileNames]);

    const onDrop = useCallback((acceptedFiles) => {
		const maxGuest = (() => {
			const n = Number(process.env.REACT_APP_UPLOAD_MAX_FILES_GUEST ?? 3);
			if (!Number.isFinite(n) || n <= 0) return Infinity;
			return Math.floor(n);
		})();
		const maxAuth = (() => {
			const n = Number(process.env.REACT_APP_UPLOAD_MAX_FILES_AUTH ?? 20);
			if (!Number.isFinite(n) || n <= 0) return Infinity;
			return Math.floor(n);
		})();
		const limit = user ? maxAuth : maxGuest;
        const newFiles = acceptedFiles.map(f => Object.assign(f, { id: `${slugifyFileName(f.name || "file")}-${generateId()}-${Date.now()}` }));
        // setFiles(prev => [...prev, ...newFiles]);
		setFiles(prev => {
			if (!Number.isFinite(limit)) return [...prev, ...newFiles];
			const remaining = limit - prev.length;
			if (remaining <= 0) {
				if (!didToastFileLimitRef.current) {
					toast({
						title: 'File limit reached',
						description: user
							? `You can upload up to ${limit} file(s) at once.`
							: `Guests can upload up to ${limit} file(s) at once. Sign in to upload more.`,
						variant: 'destructive',
					});
					didToastFileLimitRef.current = true;
				}
				return prev;
			}
			const accepted = newFiles.slice(0, remaining);
			if (accepted.length < newFiles.length && !didToastFileLimitRef.current) {
				toast({
					title: 'Some files were not added',
					description: user
						? `Only ${remaining} more file(s) can be added (limit ${limit}).`
						: `Only ${remaining} more file(s) can be added (guest limit ${limit}). Sign in to upload more.`,
					variant: 'destructive',
				});
				didToastFileLimitRef.current = true;
			}
			return [...prev, ...accepted];
		});
    }, [toast,user]);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop });

    useEffect(() => {
        setMaxUploadingSize(user ? (Setting?.maximumUploadSizeRegistered ?? 1) : (Setting?.maximumUploadSizeOffline ?? 1));
		setExpiration(Setting?.defaultExpiration || '30m');
    }, [Setting, user]);

    const removeFile = useCallback((id) =>{
		setFiles(f => f.filter(x => x.id !== id));
		if (mergingFileIds.includes(id)) {
			setMergingFileIds(ids => ids.filter(x => x !== id));
		}
	}, []);

    const toggleEncryption = useCallback(() => {
        setIsEncrypted(prev => {
            if (!prev && !password) setPassword(generateRandomPassword(5));
            return !prev;
        });
    }, [password]);

    const uploadAndMergeToZip = useCallback(async (options) => {
        toast({
            title: 'Info',
            description: 'Merging files to zip and uploading. Please wait...',
            variant: 'info',
        });
        if (!Array.isArray(mergingFileIds) || mergingFileIds.length < 2) {
            toast({
                title: 'Info',
                description: 'Please select at least 2 files to merge.',
                variant: 'info',
            });
            return;
        }
        if (!files.length) return;
        if (isLocked && unlockTime) {
            const unlockDate = new Date(unlockTime);
            const expiresAt = getExpiresTime(expiration);
            if (expiresAt.getTime() <= unlockDate.getTime()) {
                toast({
                    title: 'Error',
                    description: 'Expiration time must be later than the unlock time.',
                    variant: 'destructive',
                });
				logger.error('Expiration time must be later than the unlock time for merging zip upload');
                return;
            }
        }
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!sendingEmails.every(e => emailRegex.test(e))) {
            toast({
                title: 'Error',
                description: 'Invalid email addresses',
                variant: 'destructive',
            });
			logger.error('Invalid email addresses for merging zip upload', sendingEmails);
            return;
        }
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
            toast({
                title: 'Error',
                description: err.message || 'Upload failed',
                variant: 'destructive',
            });
            markUploadFail({ errorMessage: err?.message || 'Upload failed' });
        } finally {
            setMergingFileIds([]);
            setMergeFileNames('');
            clearMerge();
            navigate(`/recent-file`);
        }
    },[
        dispatch,
		mergingFileIds,
		mergeFileNames,
		navigate,
		files,
		isLocked,
		unlockTime,
		expiration,
		sendingEmails,
		toast,
		user,
		setMergingFileIds,
		markUploadSuccess,
		runAsUploading,
		markUploadFail,
		shareIds
    ])
    const handleSubmit = useCallback(async (guestEmail) => {
		if (Setting?.maintainanceMode?.isInMaintainance) {
			toast({
				title: 'Warning',
				description: 'Uploads are disabled during maintenance. Sorry for the inconvenience.',
				variant: 'warning',
			});
			return;
		}
        if (!files.length) return;

        if (isLocked && unlockTime) {
            const unlockDate = new Date(unlockTime);
            const expiresAt = getExpiresTime(expiration);
            if (expiresAt.getTime() <= unlockDate.getTime()) {
                toast({
                    title: 'Error',
                    description: 'Expiration time must be later than the unlock time.',
                    variant: 'destructive',
                });
                return;
            }
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!sendingEmails.every(e => emailRegex.test(e))) {
            toast({
                title: 'Error',
                description: 'Invalid email addresses',
                variant: 'destructive',
            });
            return;
        }
        try {
            const attemptResp = await createUploadAttempt(
                {
                    userId: user?._id,
                    guestEmail,
                    expiresAt: getExpiresTime(expiration),
                    recipientEmails: sendingEmails,
                    files,
                    totalBytes: files.reduce((s, f) => s + (f.size || 0), 0),
                    note: note.trim(),
                    zipMerged: (mergingFileIds?.length || 0) > 1,
                    deleteAfterDownload,
                    isLocked,
                    autoExtend,
                    requiredAccess,
                    maxAccesses,
                    inactivityDays,
                },
                { enforce: true }
            );
            if (attemptResp && attemptResp.canUpload === false) {
                if (isBrowser) {
                    window.dispatchEvent(new CustomEvent('pricing:open-modal', {
                        detail: {
                            reason: attemptResp?.code || 'INSUFFICIENT_TOKENS',
                            message: attemptResp?.message,
                            requiredTokens: attemptResp?.meta?.requiredTokens,
                            tokenBalance: attemptResp?.meta?.tokenBalance,
                        },
                    }));
                }
                toast({
                    title: 'Not enough tokens',
                    description: attemptResp?.message || 'Insufficient tokens to upload. Recharge tokens or subscribe to continue.',
                    variant: 'destructive',
                });
                return;
            }
        } catch (error) {
            logger.error('Failed to create upload attempt', error);
            if (!user && (error?.code === 'GUEST_UPLOAD_SESSION_LIMIT' || error?.code === 'MAX_FILES_LIMIT' || error?.status === 429) && isBrowser) {
                promptUploadSignIn(error);
            }
            toast({
                title: 'Unable to start upload',
                description: error?.message || 'Could not start upload. Please try again.',
                variant: 'destructive',
            });
            return;
        }

        setIsFullLoading(true);
        try {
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
                    maxAccesses: maxAccesses ? parseInt(maxAccesses,10) : null,
                    inactivityDays: inactivityDays ? parseInt(inactivityDays,10) : null,
                    autoExtend,
                    autoExtendThreshold: autoExtend ? parseInt(autoExtendThreshold,10) : null,
                    autoExtendBy: autoExtend ? autoExtendBy : null,
					willMergeZip: mergingFileIds.includes(id) ?? false,
                };
                const { fileUrl, fileId } = await uploadFile(shareDetails) || {};
                if (fileUrl) {
                    setShareIds(prev => ({ ...prev, [tempId]: id }));
					setIsFullLoading(false);
					markUploadSuccess({ shareIds: Object.values(shareIds || {}) });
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
                    maxAccesses: maxAccesses ? parseInt(maxAccesses,10) : null,
                    inactivityDays: inactivityDays ? parseInt(inactivityDays,10) : null,
                    autoExtend,
                    autoExtendThreshold: autoExtend ? parseInt(autoExtendThreshold,10) : null,
                    autoExtendBy: autoExtend ? autoExtendBy : null,
                   	willMergeZip: mergingFileIds.includes(id) ?? false,
                };
                const { fileUrl, fileId: returnedId } = await uploadFile(shareDetails) || {};
                if (fileUrl) {
                    const finalId = returnedId || id;
                    uploadedIds.push(finalId);
                    setShareIds(prev => ({ ...prev, [tempId]: finalId }));
					if (Array.isArray(mergingFileIds) && mergingFileIds.includes(finalId)) {
						const state = readMerge();
						const uploaded = new Set([...(state.uploaded || []), finalId]);
						saveMerge({ fileIds: mergingFileIds, name: mergeFileNames, uploaded: Array.from(uploaded) });
					}
                } else break;
            }
           if (mergingFileIds.length > 0) {
               const state = readMerge();
               const uploadedSet = new Set(state.uploaded || uploadedIds);
               const allReady = mergingFileIds.every(fid => uploadedSet.has(fid));
               if (!allReady) {
                   toast({
                       title: 'Info',
                       description: 'ZIP merge pending. Upload remaining selected files to finish.',
                       variant: 'info',
                   });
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
            toast({
                title: 'Error',
                description: err.message || 'Upload failed',
                variant: 'destructive',
            });
            markUploadFail({ errorMessage: err?.message || 'Upload failed' });
        }
	}, [
		markUploadFail,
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
        maxAccesses,
        inactivityDays,
        autoExtend,
        autoExtendThreshold,
        autoExtendBy,
		deleteAfterDownload,
		requiredAccess,
        navigate,
		mergingFileIds,
		uploadAndMergeToZip,
		setIsFullLoading,
		Setting,
		user,
		createUploadAttempt,
		markUploadSuccess,
		mergeFileNames,
		shareIds,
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

    const totalBytes = useMemo(() => files.reduce((s, f) => s + (f?.size || 0), 0), [files]);
    const maxBytes = useMemo(() => Math.max(0, (maxUploadingSize || 0) * 1024 * 1024 * 1024), [maxUploadingSize]);

    const didToastOverLimitRef = useRef(false);
    useEffect(() => {
        if (!maxBytes) return;
        const isOver = totalBytes > maxBytes;
        if (isOver && !didToastOverLimitRef.current) {
            toast({
                title: 'Error',
                description: `Total selected size ${formatBytes(totalBytes)} exceeds limit ${formatBytes(maxBytes)}. Remove files to proceed.`,
                variant: 'destructive',
            });
            didToastOverLimitRef.current = true;
        } else if (!isOver && didToastOverLimitRef.current) {
            didToastOverLimitRef.current = false;
        }
    }, [totalBytes, maxBytes, toast]);

    return (
        <div className='rounded-xl relative border border-separate p-2 sm:p-4 max-w-full sm:max-w-3xl mx-auto bg-white dark:bg-gray-800 overflow-visible'>
            <div className={`w-full overflow-y-auto ${files.length > 0 ? 'max-h-[60vh]' : 'max-h-min'} overflow-auto custom-scroll`}>
				<div className="mb-4">
					<ResumeUploadBanner
						onResume={(file, fileId) => {
							const withId = Object.assign(file, { id: fileId });
							setFiles(prev => [...prev, withId]);
						}}
						onResumeButtonClick={()=>{
							navigate('/upload')
						}}
					/>
				</div>
					{files.length <= 0 ? (
						<div
							key="dropzone"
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
						</div>
					) : (
						<div
							key="filedetails"
							className="h-full flex flex-col"
						>
							<div className="mb-4 flex items-center">
								<Button
									variant="ghost"
									size="sm"
									className="flex items-center gap-2 text-sm sm:text-base"
									onClick={()=>{
										setFiles([]);
										setMergingFileIds([]);
									}}
								>
									<ChevronLeft className="h-5 w-5" />
									<span>Back</span>
								</Button>
							</div>
							<div className="flex-1 pr-1 custom-scroll">
								<UploadTotalsBar
									filesCount={files.length}
									totalBytes={totalBytes}
									maxBytes={maxBytes}
									barBaseColor="emerald"
								/>
								{
								files.length > 0 && (
									<SelectedFilesList
										files={files}
										isExpanded={isExpanded}
										toggleExpand={() => setIsExpanded(!isExpanded)}
										removeFile={removeFile}
										clearAllFiles={() => {
											setFiles([]);
											setMergingFileIds([]);
										}}
										shareIds={shareIds}
										mergeTozipFileIds={mergingFileIds}
										setMergeToZip={setMergingFileIds}
										tokensPerFile={tokensPerFileEstimate}
										tokenCostDetails={{
											baseUploadCost: estimatedBaseUploadTokenCost,
											premiumFeatureCount: premiumFeatureCountEstimate,
											premiumFeatureTokenCost: estimatedPremiumFeatureTokenCost,
										}}
									/>
								)
							}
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
										className="w-full p-2 border-dotted border rounded-md border-gray-300 dark:border-gray-600 shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-800 dark:text-white"
									/>
									<p className="mt-1 text-xs sm:text-sm text-gray-500 dark:text-gray-400">
										Leave blank to use a default name. Avoid special characters.
									</p>
								</div>
							)}

							<div className="mt-2 space-y-2">
								<div>
									<label className="flex items-center text-sm sm:text-base font-medium text-gray-700 dark:text-gray-300 mb-1">
										<FaClock className="h-4 w-4 mr-1" />
										Set Expiration
									</label>
									<select
										value={expiration}
										defaultValue={Setting?.defaultExpiration || "60m"}
										onChange={(e) => setExpiration(e.target.value)}
										className="w-full border-dashed border-2 rounded-md border-gray-300 dark:border-gray-600 shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-800 dark:text-white text-sm sm:text-base"
									>
										{Setting?.fileExpiresTime?.map((expire, index) => {
											const locked = expire?.requiredLogin && !user;
											return (
												<option disabled={locked} key={index} value={expire.value}>
													{expire.label} {locked && '(Log In to Unlock)'}
												</option>
											);
										})}
									</select>
								</div>
								<div>
									<label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
										Add Recipient Email (Optional)
									</label>
									<TagInputForm
										isEditing
										placeholder="Add the recipient email..."
										className="w-full rounded-md border-gray-300 dark:border-gray-600 shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:focus:ring-primary-500 dark:focus:border-primary-500 text-sm sm:text-base"
										onChange={(value) => setSendingEmails(value)}
									/>
								</div>
								<NotesSection setNote={(value) => setNote(value)} />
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
									requiredAccess={requiredAccess}
									setRequiredAccess={setRequiredAccess}
									files={files}
									uploading={uploading || isFullLoading}
									progresses={progresses}
									totalProgress={totalProgress}
									handleSubmit={handleSubmit}
									uploadButtonClassName='sticky bottom-2 z-30'
								/>
							</div>
							
						</div>
					</div>
				)}
			</div>
			<UploadLoadingOverlay
				Elapsed={Elapsed}
				Speed={Speed}
				uploading={uploading}
				isFullLoading={isFullLoading}
				totalProgress={totalProgress}
			/>
		</div>
    )
};

export default SimpleFileUploader;