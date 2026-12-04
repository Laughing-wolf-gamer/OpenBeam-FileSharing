import { attributionHeaders } from '../utils/visitorAttribution';
import { trackConversion } from '../utils/analytics';
import React, {
	createContext,
	useContext,
	useState,
	useCallback,
	useEffect,
	useRef,
	useMemo
} from "react";
import { BASE_URL, getExpiresTime, getOrCreateVisitorId } from "../config";
import { useAuth } from "./AuthContext";
import logger from "../utils/logger.utils";
import { useDispatch, useSelector } from "react-redux";
import {
	clearError,
	clearMessage,
	fetchAllFolders,
	fetchRecentFoldersByUniqueId
} from "../store-slice/upload-slice";
import {
	emitUploadAttempt,
	emitUploadFail,
	emitUploadProgress,
	promptUploadSignIn,
	emitUploadSuccess
} from "../utils/uploadEvents";
import { useToast } from "../hooks/use-toast";
import { generateSeoFolderId } from "../utils/share.utils";
import { isBrowser } from "../utils/browser";
import { useData } from "./DataContext";

const CHUNK_SIZE = 1 * 1024 * 1024;
const MAX_PARALLEL_CHUNKS = 4;

const requestJSON = async (url, method = "GET", body, token) => {
	const finalToken =
		token ||
		(localStorage.getItem('token') || sessionStorage.getItem('token'));
	const res = await fetch(url, {
		method,
		keepalive: /\/upload-attempts\/[^/]+\/(success|fail)$/.test(url),
		headers: {
			"Content-Type": "application/json",
			...(url.endsWith("/upload-attempts") ? await attributionHeaders() : {}),
			...(finalToken ? { Authorization: `Bearer ${finalToken}` } : {})
		},
		...(body ? { body: JSON.stringify(body) } : {})
	});

	const data = await res.json();
	if (!res.ok) {
		const err = new Error(data?.message || "Request failed");
		err.status = res.status;
		err.code = data?.code;
		err.details = data;
		throw err;
	}

	return data;
};
const runWithConcurrency = async (tasks, limit) => {
	const results = [];
	let index = 0;
	let stopped = false;

	const workers = new Array(limit).fill(null).map(async () => {
		try {
			while (!stopped && index < tasks.length) {
				const i = index++;
				results[i] = await tasks[i]();
			}
		} catch (error) {
			stopped = true;
			throw error;
		}
	});

	const settled = await Promise.allSettled(workers);
	const failure = settled.find((result) => result.status === "rejected");
	if (failure) throw failure.reason;
	return results;
};

const uploadChunkWithRetry = async (url, options, retries = 3) => {
	for (let i = 0; i < retries; i++) {
		try {
			const res = await fetch(url, options);
			if (!res.ok) throw new Error("Chunk upload failed");
			return res;
		} catch (err) {
			if (i === retries - 1) throw err;
			await new Promise((r) => setTimeout(r, 1000 * (i + 1)));
		}
	}
};

const formatElapsed = (seconds) => {
	const m = Math.floor(seconds / 60).toString().padStart(2, "0");
	const s = (seconds % 60).toString().padStart(2, "0");
	return `${m}:${s}`;
};

const FolderUploadContext = createContext();
export const useFolderUpload = () => useContext(FolderUploadContext);

export const FolderUploadProvider = ({ children }) => {
	const dispatch = useDispatch();
	const { Setting } = useData();
	const { toast } = useToast();
	const { user,isLoading: authLoading } = useAuth();

	const {
		folderTree,
		isLoading,
		error,
		message,
		selectedFolderTree,
	} = useSelector(
		(state) => state.uploads
	);

	const [uploads, setUploads] = useState(null);
	const [uploading, setUploading] = useState(false);
	const [attemptId, setAttemptId] = useState(null);

	const [uploadSpeed, setUploadSpeed] = useState(0);
	const [uploadElapsedTime, setUploadElapsedTime] = useState(0);
	const [currentTime, setCurrentTime] = useState(new Date());

	const attemptIdRef = useRef(null);
	const abortControllerRef = useRef(null);
	const uploadedBytesRef = useRef(0);
	const lastProgressRef = useRef(0);
	const folderIdRef = useRef(null);
	const timerRef = useRef(null);
	const uploadStartTimeRef = useRef(null);
	const uploadSpeedRef = useRef(0);

	const isMaintenance = useMemo(
		() => Setting?.maintainanceMode?.isInMaintainance,
		[Setting]
	);

	const showMaintenanceToast = useCallback(() => {
		toast({
			title: "Error",
			description: "Uploads are disabled during maintenance.",
			variant: "destructive"
		});
	}, [toast]);

	const startUploadTimer = useCallback(() => {
		uploadStartTimeRef.current = Date.now();

		timerRef.current = setInterval(() => {
			const seconds = Math.floor(
				(Date.now() - uploadStartTimeRef.current) / 1000
			);
			setUploadElapsedTime(seconds);
			setCurrentTime(new Date());
		}, 1000);
	}, []);

	const stopUploadTimer = useCallback(() => {
		clearInterval(timerRef.current);
		timerRef.current = null;
	}, []);

	const handleAttemptAPI = async ({
		endpoint,
		body,
		eventEmitter,
		reset = false,
		overrideAttemptId
	}) => {
		const id = overrideAttemptId === undefined ? attemptIdRef.current : overrideAttemptId;
		if (!id) return;

		const { attempt, conversionRecorded } = await requestJSON(
			`${BASE_URL}/upload-attempts/${id}/${endpoint}`,
			"PATCH",
			body
		);

		eventEmitter?.({ attempt, conversionRecorded });

		if (reset && attemptIdRef.current === id) {
			setAttemptId(null);
			attemptIdRef.current = null;
		}

		return attempt;
	};

	const createUploadAttempt = useCallback(async (payload, options = {}) => {
		if (isMaintenance) return showMaintenanceToast();
		const enforce = options?.enforce === true;
		// if (!inProduction && !enforce) return null;

		const safeFiles = Array.isArray(payload?.files)
			? payload.files.map((f) => ({
				id: f?.id || f?.clientId,
				clientId: f?.clientId,
				name: f?.name,
				size: typeof f?.size === 'number' ? f.size : Number(f?.size) || 0,
				type: f?.type,
				relativePath: f?.relativePath || f?.webkitRelativePath || f?.fullPath,
			}))
			: payload?.files;
		const uniqueId = payload?.uniqueId || getOrCreateVisitorId();
		const finalPayload = {
			...payload,
			uniqueId,
			...(Array.isArray(safeFiles) ? { files: safeFiles } : {}),
		};

		const data = await requestJSON(
			`${BASE_URL}/upload-attempts`,
			"POST",
			finalPayload
		);

		const attempt = data?.attempt;
		if (attempt?._id) {
			setAttemptId(attempt._id);
			attemptIdRef.current = attempt._id;
			emitUploadAttempt({ attempt });
		}
		return data;
	}, [isMaintenance, showMaintenanceToast]);

	const markUploadSuccess = useCallback(
		(params) =>
			handleAttemptAPI({
				endpoint: "success",
				body: { shareIds: params?.shareIds || [], uniqueId: getOrCreateVisitorId() },
				eventEmitter: emitUploadSuccess,
				reset: true,
				overrideAttemptId: params?.attemptId
			}),
		[]
	);

	const markUploadFail = useCallback(
		(params) =>
			handleAttemptAPI({
				endpoint: "fail",
				body: { errorMessage: params?.errorMessage, uniqueId: getOrCreateVisitorId() },
				eventEmitter: emitUploadFail,
				reset: true,
				overrideAttemptId: params?.attemptId
			}),
		[]
	);

	const reportUploadProgress = useCallback(async (progress, id) => {
		const attemptIdLocal = id || attemptIdRef.current;
		if (!attemptIdLocal) return;

		emitUploadProgress({ attemptId: attemptIdLocal, progress });

		try {
			await requestJSON(
				`${BASE_URL}/upload-attempts/${attemptIdLocal}/progress`,
				"PATCH",
				{ progress, uniqueId: getOrCreateVisitorId() }
			);
		} catch {
			logger.error("Progress update failed");
		}
	}, []);

	const reportThrottledProgress = useCallback(
		(pct, id) => {
			if (pct - lastProgressRef.current < 2) return;
			lastProgressRef.current = pct;
			reportUploadProgress(pct, id);
		},
		[reportUploadProgress]
	);

	const createChunkUploader = ({
		chunk,
		i,
		folderId,
		relativePath,
		totalBytes,
		onProgress,
		attemptIdLocal
	}) => async () => {
		const formData = new FormData();
		formData.append("chunk", chunk);

		const start = Date.now();
		try {
			await uploadChunkWithRetry(`${BASE_URL}/upload/folder-chunk`, {
				method: "POST",
				body: formData,
				signal: abortControllerRef.current.signal,
				headers: {
					"file-id": folderId,
					"chunk-number": i.toString(),
					"file-path": relativePath
				}
			});
		} catch (error) {
			logger.error(`Chunk ${i} upload failed:`, error);
			throw error;
		}
		logger.info(`Chunk ${i} uploaded in ${(Date.now() - start) / 1000}s`);

		const duration = (Date.now() - start) / 1000;

		const speed = (chunk.size * 8) / (duration * 1024 * 1024);
		uploadSpeedRef.current =
			uploadSpeedRef.current * 0.7 + speed * 0.3;

		setUploadSpeed(uploadSpeedRef.current);

		uploadedBytesRef.current += chunk.size;

		const pct = Math.min(
			100,
			Math.round((uploadedBytesRef.current / totalBytes) * 100)
		);

		onProgress?.(pct);
		reportThrottledProgress(pct, attemptIdLocal);
	};

	const uploadFolder = useCallback(async (files, options = {}, onProgress) => {
		if (isMaintenance) return showMaintenanceToast();

		startUploadTimer();
		setUploading(true);

		abortControllerRef.current = new AbortController();
		uploadedBytesRef.current = 0;
		lastProgressRef.current = 0;

		const folderId = folderIdRef.current || generateSeoFolderId();
		folderIdRef.current = folderId;

		let attemptIdLocal = null;

		try {
			const totalBytes = files.reduce((a, f) => a + f.size, 0);
			// Create one upload attempt per folder session (enforces guest session limits + token affordability)
			try {
				if(!options.expiresAt){
					throw new Error("Expiration time is required for folder uploads.");
				}
				const folderName =
					options?.folderName ||
					(files?.[0]?.relativePath || files?.[0]?.webkitRelativePath || files?.[0]?.fullPath || '')
						.split('/')
						.filter(Boolean)?.[0] ||
					'folder';
				const attemptResp = await createUploadAttempt(
					{
						scope: 'folder',
						folderId,
						folderName,
						guestEmail: user ? '' : options?.uploadedBy || '',
						expiresAt: getExpiresTime(options?.expiresAt),
						recipientEmails: Array.isArray(options?.sendingEmail) ? options.sendingEmail : [],
						files,
						totalBytes,
						note: options?.note || '',
						zipMerged: false,
						// premium flags for token estimation
						deleteAfterDownload: !!options?.deleteAfterDownload,
						isLocked: !!options?.isLocked,
						autoExtend: !!options?.autoExtend,
						requiredAccess: !!options?.requiredAccess,
						maxAccesses: options?.maxAccesses,
						inactivityDays: options?.inactivityDays,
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
						description: attemptResp?.message || 'Insufficient tokens to upload this folder. Recharge tokens or subscribe to continue.',
						variant: 'destructive',
					});
					setUploading(false);
					stopUploadTimer();
					folderIdRef.current = null;
					return;
				}
				attemptIdLocal = attemptResp?.attempt?._id || null;
			} catch (err) {
				if (!user && (err?.code === 'GUEST_UPLOAD_SESSION_LIMIT' || err?.code === 'MAX_FILES_LIMIT' || err?.status === 429) && isBrowser) {
					promptUploadSignIn(err);
				}
				toast({
					title: 'Unable to start upload',
					description: err?.message || 'Could not start folder upload. Please try again.',
					variant: 'destructive',
				});
				setUploading(false);
				stopUploadTimer();
				folderIdRef.current = null;
				return;
			}

			const uploadItems = [];
			const tasks = [];

			for (const file of files) {
				const relativePath = file.relativePath || file.fullPath || file.webkitRelativePath || file.name;
				const totalChunks = Math.ceil(file.size / CHUNK_SIZE);

				uploadItems.push({
					originalName: file.name,
					uploadedBy: user
					? user.email
					: options.uploadedBy,
					relativePath,
					size: file.size,
					userId: user?._id ?? "",
					uniqueId: getOrCreateVisitorId(),
					createdAt: new Date().toISOString(),
					note: options?.note || "",
					expiresAt: options?.expiresAt || null,
					password: options?.password || "",
					isLocked: options?.isLocked || false,
					unlockTime: options?.unlockTime || null,
					sendingEmail: options?.sendingEmail || [],
					downloadCount: 0,
					encrypted: options?.encrypted || false,
					requiredAccess: user
					? options?.requiredAccess
					: false,
					...options
				});
				for (let i = 0; i < totalChunks; i++) {
					const chunk = file.slice(
						i * CHUNK_SIZE,
						(i + 1) * CHUNK_SIZE
					);

					tasks.push(
						createChunkUploader({
							chunk,
							i,
							folderId,
							relativePath,
							totalBytes,
							onProgress,
							attemptIdLocal
						})
					);
				}
			}

			await runWithConcurrency(tasks, MAX_PARALLEL_CHUNKS);

			const response = await requestJSON(`${BASE_URL}/upload/folder-merge`, "POST", {
				folderId,
				files: uploadItems,
				userId: user?._id ?? "",
				uniqueId: getOrCreateVisitorId(),
				attemptId: attemptIdLocal
			});

			trackConversion('share_link_created', folderId);
			await markUploadSuccess({ attemptId: attemptIdLocal }).catch((error) => {
				logger.warn("Could not record upload completion", error);
			});
			setUploads(response);
		} catch (err) {
			logger.error(err);

			toast({
				title: "Error",
				description: err.message,
				variant: "destructive"
			});

			await markUploadFail({
				errorMessage: err.message,
				attemptId: attemptIdLocal
			}).catch((error) => logger.warn("Could not record upload failure", error));
		} finally {
			setUploading(false);
			stopUploadTimer();
			folderIdRef.current = null;
		}
	}, [user, isMaintenance, showMaintenanceToast, startUploadTimer, stopUploadTimer, markUploadSuccess, markUploadFail, toast]);

	useEffect(() => {
		fetchRecentFolders?.()
	}, [user, dispatch,authLoading]);

	useEffect(() => {
		if (!error) return;
		toast({ title: "Error", description: error, variant: "destructive" });
		dispatch(clearError());
	}, [error]);

	useEffect(() => {
		if (!message) return;
		toast({ title: "Success", description: message });
		dispatch(clearMessage());
	}, [message]);
	const fetchRecentFolders = useCallback(()=>{
		if(authLoading)return;
		if (user) dispatch(fetchAllFolders({ page: 1, limit: 4 }));
		else dispatch(fetchRecentFoldersByUniqueId());
	},[user, dispatch, authLoading]);

	useEffect(() => {
		if(!isBrowser) return;
		const handleBeforeUnload = (e) => {
			if (uploading) {
				e.preventDefault();
				toast({
					title: "Upload in progress",
					description: "Are you sure you want to leave? Your upload will be interrupted.",
					variant: "warning",
				})
				e.returnValue = "Upload in progress. Are you sure?";
			}
		};

		window.addEventListener("beforeunload", handleBeforeUnload);
		return () => window.removeEventListener("beforeunload", handleBeforeUnload);
	}, [uploading]);
	const value = useMemo(() => ({
		uploadFolder,
		isLoading,
		uploads,
		folderTree,
		uploading,
		attemptId,
		selectedFolderTree,
		fetchRecentFolders,
		clearUpload: () => setUploads(null),
		cancelUpload: () => abortControllerRef.current?.abort(),
		Speed: `${uploadSpeed.toFixed(2)} Mbps`,
		Elapsed: formatElapsed(uploadElapsedTime),
		CurrentTime: currentTime.toLocaleTimeString()
	}), [uploadFolder,isLoading,selectedFolderTree, uploads, folderTree, uploading, attemptId, uploadSpeed, uploadElapsedTime, currentTime]);

	return (
		<FolderUploadContext.Provider value={value}>
			{children}
		</FolderUploadContext.Provider>
	);
};
