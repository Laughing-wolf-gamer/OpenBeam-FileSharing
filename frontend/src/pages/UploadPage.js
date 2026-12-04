import { promptUploadSignIn } from '../utils/uploadEvents';
import '../styles/scrollbar.css';
import { useState, useCallback, useEffect, useMemo, lazy, Suspense, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import { useDispatch } from 'react-redux';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { useAuth } from '../contexts/AuthContext';
import { useUploading } from '../contexts/UploadingContext';
import { generateRandomPassword } from '../utils/fileUtils';
import { CLIENT_URL, formatBytes, generateId, getExpiresTime, slugifyFileName } from '../config';
import { mergeFileToZip, mergeFileToZipUniqueId } from '../store-slice/upload-slice';
import { useData } from '../contexts/DataContext';
import SEOManager from '../hooks/SEOManager';
import logger from '../utils/logger.utils';
import { isBrowser } from '../utils/browser';
import { useToast } from '../hooks/use-toast';
import NotesSection from '../components/layouts/NotesSection';
import UploadLimitsNotice from '../components/layouts/UploadLimitsNotice';
import UploadPremiumFeatures from '../components/layouts/UploadPremiumFeatures';
import ExpiredUploadsNotice from '../components/layouts/ExpiredUploadsNotice';
import UploadHistory from '../components/layouts/UploadHistory';
import { FaClock } from 'react-icons/fa';
import { RecentFilesUploadsCardView } from '../components/layouts/RecentFilesUploadsCardView';
import UploadGuides from '../components/blog/UploadGuides';

const UploadTotalsBar = lazy(() => import('../components/layouts/UploadTotalsBar'));
const ResumeUploadBanner = lazy(() => import('../components/layouts/ResumeUploadBanner'));
const UploadLoadingOverlay = lazy(() => import('../components/layouts/UploadLoadingOverlay'));
const FileDropZone = lazy(() => import('../components/layouts/FileDropZone'));
const SelectedFilesList = lazy(() => import('../components/layouts/SelectedFilesList'));
const TagInputForm = lazy(() => import('../components/layouts/TagInputForm'));
const QuickNavButton = lazy(() => import('../components/common/QuickNavButton'));
const AdvanceSettings = lazy(() => import('../components/layouts/AdvanceSettings'));
const SKELETON_ITEMS = Array.from({ length: 5 });

const MERGE_NS = 'ob:merge:v1';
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
	const [uploadTab, setUploadTab] = useState('files');
	const [isHuman, setIsHuman] = useState(false);
	const [verifyError, setVerifyError] = useState('');
	const didToastFileLimitRef = useRef(false);
	const{
		Setting,
		seoSettings
	} = useData();
	const location = useLocation();
    const {
		Elapsed, 
		Speed,
		uploadFile, 
		uploading, 
		fileProgresses,
		getFileProgress, 
		createUploadAttempt,
		markUploadSuccess,
		markUploadFail,
		runAsUploading,
	} = useUploading();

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
    const [expiration, setExpiration] = useState(Setting?.defaultExpiration || '60m');
    const [maxUploadingSize, setMaxUploadingSize] = useState(50);
    const [isLocked, setIsLocked] = useState(false);
    const [unlockTime, setUnlockTime] = useState('');
    const [isEncrypted, setIsEncrypted] = useState(false);
    const [password, setPassword] = useState('');
    const [deleteAfterDownload, setDeleteAfterDownload] = useState(false);
    const [maxAccesses, setMaxAccesses] = useState('');
    const [inactivityDays, setInactivityDays] = useState('');
    const [requiredAccess, setRequiredAccess] = useState(false);
    const [autoExtend, setAutoExtend] = useState(false);
    const [autoExtendThreshold, setAutoExtendThreshold] = useState(5);
    const [autoExtendBy, setAutoExtendBy] = useState('1d');
	const [mergeFileNames,setMergeFileNames] = useState("");
	const workspaceIdFromQuery = useMemo(() => {
		try {
			return new URLSearchParams(location.search).get('workspaceId') || location.state?.workspaceId || '';
		} catch {
			return location.state?.workspaceId || '';
		}
	}, [location]);

	const estimatedBaseUploadTokenCost = useMemo(() => {
		const raw = process.env.REACT_APP_UPLOAD_BASE_TOKEN_COST;
		const n = raw == null ? 0 : Number(raw);
		if (!Number.isFinite(n) || n <= 0) return 0;
		return Math.floor(n);
	}, []);

	const estimatedPremiumFeatureTokenCost = useMemo(() => {
		const raw = process.env.REACT_APP_UPLOAD_PREMIUM_TOKEN_COST;
		// Default 1 token per enabled premium feature (matches backend default)
		const n = raw == null ? 1 : Number(raw);
		if (!Number.isFinite(n) || n < 0) return 1;
		return Math.floor(n);
	}, []);

	const premiumTokensPerFileEstimate = useMemo(() => {
		if (!user) return 0;
		let count = 0;
		if (deleteAfterDownload) count += 1;
		if (isLocked) count += 1;
		if (autoExtend) count += 1;
		if (requiredAccess) count += 1;
		if (Number.isFinite(Number(maxAccesses)) && Number(maxAccesses) > 0) count += 1;
		if (Number.isFinite(Number(inactivityDays)) && Number(inactivityDays) > 0) count += 1;
		return count * estimatedPremiumFeatureTokenCost;
	}, [
		autoExtend,
		deleteAfterDownload,
		inactivityDays,
		isLocked,
		maxAccesses,
		requiredAccess,
		user,
		estimatedPremiumFeatureTokenCost,
	]);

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
	}, [autoExtend, deleteAfterDownload, inactivityDays, isLocked, maxAccesses, requiredAccess, user]);

	const isPremiumUser = useMemo(() => {
		if (!user) return false;
		if (user.role === 'admin' || user.role === 'superadmin') return true;
		return Boolean(user.hasActiveSubscription);
	}, [user]);

	const tokensPerFileEstimate = useMemo(() => {
		if (!user) return 0;
		if (isPremiumUser) return 0;
		return Math.max(0, estimatedBaseUploadTokenCost + premiumTokensPerFileEstimate);
	}, [estimatedBaseUploadTokenCost, isPremiumUser, premiumTokensPerFileEstimate, user]);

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
		} else {
			clearForm();
			// clearMerge();
		}
	}, [Setting?.defaultExpiration, hasResumePending]);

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
		maxAccesses,
		inactivityDays,
		requiredAccess,
		autoExtend,
		autoExtendThreshold,
		autoExtendBy,
		mergeingFileIds,
		mergeFileNames,
	]);

	useEffect(() => {
		if(!isBrowser) return;
		const onResumeChanged = () => {
			if (!hasResumePending()) {
				clearForm();
				// clearMerge();

				setMergeingFileIds([]);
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
				setAutoExtendBy('');
				setExpiration(user?.fileSettings?.defaultExpiry || '60m');
			}
		};
		window.addEventListener('resume:changed', onResumeChanged);
		return () => window.removeEventListener('resume:changed', onResumeChanged);
	}, [user]);

	useEffect(() => {
		// saveMerge({ fileIds: mergeingFileIds, name: mergeFileNames });
	}, [mergeingFileIds, mergeFileNames]);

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
    }, [toast, user]);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop });

    useEffect(() => {
        setMaxUploadingSize(user ? (Setting?.maximumUploadSizeRegistered ?? 1) : (Setting?.maximumUploadSizeOffline ?? 1));
    }, [Setting, user]);
	

    const isFileUploading = useCallback((id) => {
        return uploading && fileProgresses && fileProgresses[id] && fileProgresses[id].status === 'uploading';
    }, [uploading, fileProgresses]);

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
		if (!isHuman) {
			setVerifyError('Please verify you are human before uploading.');
			toast({
				title: 'Human verification required',
				description: 'Please complete the human verification (CAPTCHA) before uploading.',
				variant: 'destructive',
			});
			return;
		}
		setVerifyError('');
		toast({
			title: 'Merging files to ZIP',
			description: 'Merging files to zip and uploading. Please wait...',
			variant: 'info',
		});
		if (mergeingFileIds.length < 2) {
			toast({
				title: 'Insufficient files',
				description: 'Please select at least 2 files to merge.',
				variant: 'warning',
			});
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
			toast({
				title: 'Invalid email addresses',
				description: 'Please provide valid email addresses.',
				variant: 'error',
			})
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
			toast({
				title: 'Upload failed',
				description: err.message || 'Upload failed',
				variant: 'destructive',
			});
			markUploadFail({ errorMessage: err?.message || 'Upload failed' });
		} finally {
			setMergeingFileIds([]);
			setMergeFileNames('');
			if (workspaceIdFromQuery) {
				navigate(`/workspace/${workspaceIdFromQuery}`);
			} else {
				navigate('/recent-file');
			}
		}
	},[
		dispatch,
		mergeingFileIds,
		mergeFileNames,
		navigate,
		workspaceIdFromQuery,
		files,
		isLocked,
		unlockTime,
		expiration,
		sendingEmails,
		toast,
		user,
		setMergeingFileIds,
		markUploadSuccess,
		runAsUploading,
		isHuman
	])

	const handleSubmit = useCallback(async (guestEmail,extra = {}) => {
		if (!isHuman) {
			setVerifyError('Please verify you are human before uploading.');
			toast({
				title: 'Human verification required',
				description: 'Please complete the human verification (CAPTCHA) before uploading.',
				variant: 'destructive',
			});
			return;
		}
		setVerifyError('');
		if (Setting?.maintainanceMode?.isInMaintainance) {
			toast({
				title: 'Uploads disabled',
				description: 'Uploads are disabled during maintenance. Sorry for the inconvenience.',
				variant: 'warning',
			});
			return;
		}
        if (!files.length){
			toast({
				title: 'No files selected',
				description: 'Please select files to upload.',
				variant: 'warning',
			})
			return;
		};
		
        if (isLocked && unlockTime) {
            const unlockDate = new Date(unlockTime);
            const expiresAt = getExpiresTime(expiration);
            if (expiresAt.getTime() <= unlockDate.getTime()) {
                toast({
                    title: 'Invalid expiration time',
                    description: 'Expiration time must be later than the unlock time.',
                    variant: 'error',
                });
                return;
            }
        }

        // Emails
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!sendingEmails.every(e => emailRegex.test(e))) {
            toast({
                title: 'Invalid email addresses',
                description: 'Please provide valid email addresses.',
                variant: 'error',
            });
            return;
        }
		try {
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
						zipMerged: (mergeingFileIds?.length || 0) > 1,
						deleteAfterDownload,
						// premium settings for server-side token estimation
						isLocked,
						autoExtend,
						requiredAccess,
						maxAccesses,
						inactivityDays,
					},
					{ enforce: true }
				);
				logger.info('Upload attempt response', attemptResp);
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
            if (files.length === 1) {
                const tempId = files[0].id;
                const id = files[0].id;
                setShareIds(prev => ({ ...prev, [tempId]: id }));
                const shareDetails = {
                    id,
                    uploadedBy: user ? user.email : guestEmail,
                    file: files[0],
					workspaceId: workspaceIdFromQuery || undefined,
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
                    maxAccesses: user ? (maxAccesses ? parseInt(maxAccesses,10) : null) : null,
                    inactivityDays: user ? (inactivityDays ? parseInt(inactivityDays,10) : null) : null,
                    autoExtend: user ? autoExtend : false,
                    autoExtendThreshold: user ? (autoExtend ? parseInt(autoExtendThreshold,10) : null) : null,
                    autoExtendBy: user ? (autoExtend ? autoExtendBy : null) : null,
                    requiredAccess: user ? requiredAccess : false,
					willMergeZip: mergeingFileIds.length > 0 ? mergeingFileIds.includes(id): false,
                };
                
                const { fileUrl, fileId } = await uploadFile(shareDetails) || {};
                if (fileUrl) {
					setShareIds(prev => ({ ...prev, [tempId]: id }));
					setIsFullLoading(false);
					markUploadSuccess({ shareIds: Object.values(shareIds || {}) });
					if (workspaceIdFromQuery) {
						navigate(`/workspace/${workspaceIdFromQuery}`);
					} else {
						navigate(`/share/${fileId || id}`);
					}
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
					workspaceId: workspaceIdFromQuery || undefined,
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
					maxAccesses: user ? (maxAccesses ? parseInt(maxAccesses,10) : null) : null,
					inactivityDays: user ? (inactivityDays ? parseInt(inactivityDays,10) : null) : null,
					autoExtend: user ? autoExtend : false,
					autoExtendThreshold: user ? (autoExtend ? parseInt(autoExtendThreshold,10) : null) : null,
					autoExtendBy: user ? (autoExtend ? autoExtendBy : null) : null,
					requiredAccess: user ? requiredAccess : false,
					willMergeZip: mergeingFileIds.length > 0 ? mergeingFileIds.includes(id): false,
				};				
				const { fileUrl, fileId: returnedId } = await uploadFile(shareDetails) || {};
				if (fileUrl) {
					const finalId = returnedId || id;
					uploadedIds.push(finalId);
					setShareIds(prev => ({ ...prev, [tempId]: finalId }));
						if (Array.isArray(mergeingFileIds) && mergeingFileIds.includes(finalId)) {
							// const state = readMerge();
							const uploaded = new Set([...([]), finalId]);
							saveMerge({ fileIds: mergeingFileIds, name: mergeFileNames, uploaded: Array.from(uploaded) });
						}
					} else {
					break;
				}
			}
			if(mergeingFileIds.length > 0){
				const uploadedSet = new Set(uploadedIds);
				const allReady = mergeingFileIds.every(fid => uploadedSet.has(fid));
				if (!allReady) {
					toast({
						title: 'Waiting for uploads to complete',
						description: 'Merging to ZIP will start automatically once all selected files are uploaded.',
						variant: 'info',
					});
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
				if (workspaceIdFromQuery) {
					navigate(`/workspace/${workspaceIdFromQuery}`);
				} else {
					navigate('/recent-file');
				}
			}
			
        } catch (err) {
            toast({
				title: 'Upload failed',
				description: err.message || 'Upload failed',
				variant: 'destructive',
			});
			markUploadFail({ errorMessage: err?.message || 'Upload failed' });
			setIsFullLoading(false);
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
		Setting,
		isHuman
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
	}, [files, getFileProgress, fileProgresses]);

    const totalBytes = useMemo(() => files.reduce((s, f) => s + (f?.size || 0), 0), [files]);
    const maxBytes = useMemo(() => Math.max(0, (maxUploadingSize || 0) * 1024 * 1024 * 1024), [maxUploadingSize]);
	
	useEffect(() => {
		if (!maxBytes) return;
		const isOver = totalBytes > maxBytes;
		if (isOver && !didToastOverLimitRef.current) {
			toast({
				title: 'File size limit exceeded',
				description: `Total file size (${formatBytes(totalBytes)}) exceeds the maximum allowed (${formatBytes(maxBytes)}). Please remove some files or reduce their size.`,
				variant: 'destructive',
			});
			didToastOverLimitRef.current = true;
		} else if (!isOver && didToastOverLimitRef.current) {
			didToastOverLimitRef.current = false;
		}
	}, [totalBytes, maxBytes, toast]);
	return (
		<div className="bg-gray-50 dark:bg-gray-900 py-8 sm:py-10 lg:py-12">
			<div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">			
				<div className="text-center space-y-3 mb-8 sm:mb-10">
					<SEOManager
						pageType='webpage'
						title={seoSettings?.UploadPageSeo?.title || "Upload Files - Openbeam"}
						description={
							seoSettings?.UploadPageSeo?.description ||
							"Upload files securely with Openbeam."
						}
						keywords={seoSettings?.UploadPageSeo?.keywords}
						canonical={seoSettings?.UploadPageSeo?.cannonical || `${CLIENT_URL}/upload`}
					/>

					<h3 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-gray-900 dark:text-white">
						Upload & Share Files
					</h3>

					<p className="text-sm sm:text-base lg:text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
						Securely share files with anyone, anywhere.
					</p>
				</div>

				<div
					role="tablist"
					aria-label="Uploads"
					className="mb-4 flex gap-2"
					onKeyDown={(event) => {
						if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
						event.preventDefault();
						const tab = uploadTab === 'files' ? 'history' : 'files';
						setUploadTab(tab);
						event.currentTarget.querySelector(`#upload-${tab}-tab`)?.focus();
					}}
				>
					{[['files', 'Upload files'], ['history', 'History']].map(([tab, label]) => (
						<button
							key={tab}
							type="button"
							role="tab"
							id={`upload-${tab}-tab`}
							aria-controls={`upload-${tab}-panel`}
							aria-selected={uploadTab === tab}
							tabIndex={uploadTab === tab ? 0 : -1}
							onClick={() => setUploadTab(tab)}
							className={`rounded-full px-4 py-2 text-sm font-medium transition ${
								uploadTab === tab ? 'bg-blue-600 text-white' : 'bg-white text-gray-700 dark:bg-gray-800 dark:text-gray-200'
							}`}
						>
							{label}
						</button>
					))}
				</div>
				<div className="pb-8 flex flex-col relative md:flex-row gap-8">
					<main className="mx-auto max-w-7xl w-full">
						<div id="upload-history-panel" role="tabpanel" aria-labelledby="upload-history-tab" hidden={uploadTab !== 'history'}>
							{uploadTab === 'history' && <Card><UploadHistory /></Card>}
						</div>
						<div id="upload-files-panel" role="tabpanel" aria-labelledby="upload-files-tab" hidden={uploadTab !== 'files'}>
						<Card>
							<CardHeader>
								<CardTitle>Select Files</CardTitle>
							</CardHeader>

								<CardContent className="relative space-y-6">
								<div className="mb-6">
									{verifyError && (
										<div className="text-red-500 text-sm mt-2">{verifyError}</div>
									)}
								</div>
								<Suspense
									fallback={
										<div className="h-32 sm:h-40 rounded-xl border-2 border-dashed animate-pulse" />
									}
								>
									<FileDropZone 
										getRootProps = {getRootProps}
										getInputProps = {getInputProps} 
										isDragActive = {isDragActive}
										user = {user}
										Setting = {Setting}
										maximumUploadSize = {`${user
												? (Setting?.maximumUploadSizeRegistered ?? 1)
												: (Setting?.maximumUploadSizeOffline ?? 1)} GB`}
									/>
								</Suspense>

								<ExpiredUploadsNotice />
								<ResumeUploadBanner onResume={(file, fileId) => {
										const withId = Object.assign(file, { id: fileId });
										setFiles(prev => [...prev, withId]);
									}} 
								/>

								<UploadTotalsBar
									filesCount={files.length}
									totalBytes={totalBytes}
									maxBytes={maxBytes}
								/>

								{files.length > 0 && (
									<Suspense fallback={<div className="h-40 animate-pulse rounded-xl" />}>
										<SelectedFilesList {...{
											files,
											isExpanded,
											toggleExpand: () => setIsExpanded(!isExpanded),
											removeFile,
											clearAllFiles: () => setFiles([]),
											shareIds,
											disabledFiles,
											onCrossRemove: handleCrossRemove,
											mergeTozipFileIds: mergeingFileIds,
											setMergeToZip: setMergeingFileIds,
											tokensPerFile: tokensPerFileEstimate,
											tokenCostDetails: {
												baseUploadCost: estimatedBaseUploadTokenCost,
												premiumFeatureCount: premiumFeatureCountEstimate,
												premiumFeatureTokenCost: estimatedPremiumFeatureTokenCost,
											},
										}} />
									</Suspense>
								)}

								{mergeingFileIds?.length > 0 && (
									<div className="space-y-3">
										<label className="text-sm dark:text-white font-medium">ZIP-FolderName <span>(Optional)</span></label>
										<input
											value={mergeFileNames}
											onChange={(e) => setMergeFileNames(e.target.value)}
											className="w-full px-2 py-2 border-dashed border-2 rounded-md border-gray-300 dark:border-gray-600 shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-800 dark:text-white text-sm sm:text-base"
											placeholder="project-assets.zip"
										/>
									</div>
								)}

								<div className="space-y-3">
									<label className="flex items-center text-sm sm:text-base font-medium text-gray-700 dark:text-gray-300 mb-1">
										<FaClock className="h-4 w-4 mr-1" />
										Set Expiration
									</label>
									<select
										defaultValue={Setting?.defaultExpiration || '60m'}
										value={expiration}
										onChange={(e) => setExpiration(e.target.value)}
										className="w-full border-dashed border-2 rounded-md border-gray-300 dark:border-gray-600 shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-800 dark:text-white text-sm sm:text-base"
									>
										{Setting?.fileExpiresTime?.map((expire, i) => (
											<option key={i} value={expire.value}>
												{expire.label}
											</option>
										))}
									</select>

									<TagInputForm onChange={setSendingEmails} />
									<NotesSection setNote={setNote} />
									<UploadLimitsNotice
										scope="file"
										totalFiles={files.length}
										deleteAfterDownload={deleteAfterDownload}
										isLocked={isLocked}
										autoExtend={autoExtend}
										requiredAccess={requiredAccess}
										maxAccesses={maxAccesses}
										inactivityDays={inactivityDays}
										onPurchaseTokens={()=> navigate('/pricing')}
									/>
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
										handleSubmit={handleSubmit}
										uploading={uploading || isFullLoading}
										files={files}
										progresses={fileProgresses}
										totalProgress={totalProgress}
										handleHumanVerify={setIsHuman}
									/>
								</div>
							</CardContent>
						</Card>
						</div>
					</main>

					<aside className="md:min-w-[10vw] sticky self-start top-10 w-full">
						<RecentFilesUploadsCardView />
						<QuickNavButton/>
					</aside>
				</div>
				<UploadPremiumFeatures />
				<UploadGuides />
				<UploadLoadingOverlay
					Elapsed={Elapsed}
					Speed={Speed}
					uploading={uploading}
					isFullLoading={isFullLoading}
					totalProgress={totalProgress}
					className="w-full h-full"
				/>
			</div>
		</div>
	);
};


