import React, {
	createContext,
	useContext,
	useState,
	useCallback,
	useEffect,
	useRef,
	useMemo
} from "react";
import { BASE_URL, getOrCreateVisitorId, inProduction } from "../config";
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
	emitUploadSuccess
} from "../utils/uploadEvents";
import { useSettings } from "./SettingContext";
import { useToast } from "../hooks/use-toast";
import { generateSeoFolderId } from "../utils/share.utils";
import { isBrowser } from "../utils/browser";

const CHUNK_SIZE = 1 * 1024 * 1024;
const MAX_PARALLEL_CHUNKS = 4;

const requestJSON = async (url, method = "GET", body, token) => {
	const res = await fetch(url, {
		method,
		headers: {
			"Content-Type": "application/json",
			...(token ? { Authorization: `Bearer ${token}` } : {})
		},
		...(body ? { body: JSON.stringify(body) } : {})
	});

	const data = await res.json();
	if (!res.ok) throw new Error(data?.message || "Request failed");

	return data;
};
const runWithConcurrency = async (tasks, limit) => {
	const results = [];
	let index = 0;

	const workers = new Array(limit).fill(null).map(async () => {
		while (index < tasks.length) {
			const i = index++;
			results[i] = await tasks[i]();
		}
	});

	await Promise.all(workers);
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
	const { Setting } = useSettings();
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
		if (!inProduction) return;

		const id = overrideAttemptId || attemptIdRef.current;
		if (!id) return;

		const { attempt } = await requestJSON(
			`${BASE_URL}/upload-attempts/${id}/${endpoint}`,
			"PATCH",
			body
		);

		eventEmitter?.({ attempt });

		if (reset) {
			setAttemptId(null);
			attemptIdRef.current = null;
		}

		return attempt;
	};

	const createUploadAttempt = useCallback(async (payload) => {
		if (isMaintenance) return showMaintenanceToast();
		if (!inProduction) return null;

		const { attempt } = await requestJSON(
			`${BASE_URL}/upload-attempts`,
			"POST",
			payload
		);

		setAttemptId(attempt?._id);
		attemptIdRef.current = attempt?._id;

		emitUploadAttempt({ attempt });
		return attempt;
	}, [isMaintenance, showMaintenanceToast]);

	const markUploadSuccess = useCallback(
		(params) =>
			handleAttemptAPI({
				endpoint: "success",
				body: { shareIds: params?.shareIds || [] },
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
				body: { errorMessage: params?.errorMessage },
				eventEmitter: emitUploadFail,
				reset: true,
				overrideAttemptId: params?.attemptId
			}),
		[]
	);

	const reportUploadProgress = useCallback(async (progress, id) => {
		if (!inProduction) return;

		const attemptIdLocal = id || attemptIdRef.current;
		if (!attemptIdLocal) return;

		emitUploadProgress({ attemptId: attemptIdLocal, progress });

		try {
			await requestJSON(
				`${BASE_URL}/upload-attempts/${attemptIdLocal}/progress`,
				"PATCH",
				{ progress }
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
				uniqueId: getOrCreateVisitorId()
			});

			await markUploadSuccess({ attemptId: attemptIdLocal });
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
			});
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