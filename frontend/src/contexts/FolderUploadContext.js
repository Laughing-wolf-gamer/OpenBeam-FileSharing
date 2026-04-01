import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useRef,
  useMemo
} from "react";
import { v4 as uuidv4 } from "uuid";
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

/* ================= CONSTANTS ================= */

const CHUNK_SIZE = 1 * 1024 * 1024; // 1MB
const MAX_PARALLEL_CHUNKS = 4;

/* ================= HELPERS ================= */

const postJSON = async (url, body, token) => {
	const res = await fetch(url, {
		method: "POST",
		headers: {
		"Content-Type": "application/json",
		...(token ? { Authorization: `Bearer ${token}` } : {})
		},
		body: JSON.stringify(body)
	});

	const data = await res.json();
	if (!res.ok) throw new Error(data?.message || "Request failed");
	return data;
};

const patchJSON = async (url, body, token) => {
	const res = await fetch(url, {
		method: "PATCH",
		headers: {
		"Content-Type": "application/json",
		...(token ? { Authorization: `Bearer ${token}` } : {})
		},
		body: JSON.stringify(body)
	});

	const data = await res.json();
	if (!res.ok) throw new Error(data?.message || "Request failed");
	return data;
};

/* Concurrency limiter */

const runWithConcurrency = async (tasks, limit) => {
	const results = [];
	let index = 0;

	const workers = new Array(limit).fill(null).map(async () => {
		while (index < tasks.length) {
		const currentIndex = index++;
		results[currentIndex] = await tasks[currentIndex]();
		}
	});

	await Promise.all(workers);
	return results;
};

/* Retry helper */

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
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
};
const FolderUploadContext = createContext();
export const useFolderUpload = () => useContext(FolderUploadContext);

export const FolderUploadProvider = ({ children }) => {
	const dispatch = useDispatch();
	const { Setting } = useSettings();
	const [uploadElapsedTime, setUploadElapsedTime] = useState(0);
	const [currentTime, setCurrentTime] = useState(new Date());
	const timerRef = useRef(null);
	const uploadStartTimeRef = useRef(null);
	const uploadSpeedRef = useRef(0);
	const [uploadSpeed, setUploadSpeed] = useState(0);
	const { folderTree, error, message } = useSelector(
		(state) => state.uploads
	);

	const { toast } = useToast();
	const { user } = useAuth();

	const [uploads, setUploads] = useState(null);
	const [attemptId, setAttemptId] = useState(null);
	const [uploading, setUploading] = useState(false);

	const attemptIdRef = useRef(null);
	const abortControllerRef = useRef(null);
	const uploadedBytesRef = useRef(0);
	const lastProgressRef = useRef(0);
	const folderIdRef = useRef(null);

	const isMaintenance = useMemo(() => {
		return Setting?.maintainanceMode?.isInMaintainance;
	}, [Setting]);

	const showMaintenanceToast = useCallback(() => {
		toast({
			title: "Error",
			description: "Uploads are disabled during maintenance.",
			variant: "destructive"
		});
	}, [toast]);

	const getAttemptId = useCallback(() => {
		return attemptIdRef.current;
	}, []);

	const cancelUpload = useCallback(() => {
		abortControllerRef.current?.abort();
		setUploading(false);
	}, []);

	/* ================= ATTEMPT APIs ================= */

	const createUploadAttempt = useCallback(
		async ({
		userId,
		guestEmail,
		recipientEmails,
		files,
		note,
		zipMerged
	}) => {
		if (isMaintenance) {
			showMaintenanceToast();
			return null;
		}

		if (!inProduction) return null;

		const payload = {
			userId,
			guestEmail,
			recipientEmails,
			files: (files || []).map((f) => ({
				id: f.id,
				name: f.name,
				size: f.size,
				type: f.type
			})),
			note,
			zipMerged: !!zipMerged,
			userAgent: navigator.userAgent
		};

		const { attempt } = await postJSON(
			`${BASE_URL}/upload-attempts`,
			payload
		);

		const id = attempt?._id || null;

		setAttemptId(id);
		attemptIdRef.current = id;

		emitUploadAttempt({ attempt });

		return attempt;
		},
		[isMaintenance, showMaintenanceToast]
	);

	const reportUploadProgress = useCallback(
		async (progress, overrideAttemptId) => {
		if (!inProduction) return;

		const id = overrideAttemptId || attemptIdRef.current;
		if (!id) return;

		emitUploadProgress({ attemptId: id, progress });

		try {
			await patchJSON(
			`${BASE_URL}/upload-attempts/${id}/progress`,
			{ progress }
			);
		} catch {
			logger.error("Failed to report upload progress");
		}
		},
		[]
	);

	const reportThrottledProgress = useCallback(
		(pct, attemptIdLocal) => {
		if (pct - lastProgressRef.current < 2) return;

		lastProgressRef.current = pct;

		reportUploadProgress(pct, attemptIdLocal);
		},
		[reportUploadProgress]
	);

	const markUploadSuccess = useCallback(
		async ({ shareIds = [], attemptId: overrideAttemptId } = {}) => {
		if (!inProduction) return;

		const id = overrideAttemptId || attemptIdRef.current;
		if (!id) return;

		const { attempt } = await patchJSON(
			`${BASE_URL}/upload-attempts/${id}/success`,
			{ shareIds }
		);

		emitUploadSuccess({ attempt });

		setAttemptId(null);
		attemptIdRef.current = null;

		return attempt;
		},
		[]
	);

	const markUploadFail = useCallback(
		async ({ errorMessage, attemptId: overrideAttemptId }) => {
		if (!inProduction) return;

		const id = overrideAttemptId || attemptIdRef.current;
		if (!id) return;

		const { attempt } = await patchJSON(
			`${BASE_URL}/upload-attempts/${id}/fail`,
			{ errorMessage }
		);

		emitUploadFail({ attempt });

		setAttemptId(null);
		attemptIdRef.current = null;

		return attempt;
		},
		[]
	);

	/* ================= MAIN UPLOAD ================= */

	const uploadFolder = useCallback(
		async (files, options = {}, onProgress) => {
			if (isMaintenance) {
				showMaintenanceToast();
				return null;
			}
			if (!timerRef.current) startUploadTimer();

			setUploading(true);

			abortControllerRef.current = new AbortController();

			uploadedBytesRef.current = 0;
			lastProgressRef.current = 0;

			if (!folderIdRef.current) {
				folderIdRef.current = uuidv4();
			}

			const folderId = folderIdRef.current;

			let attemptIdLocal = null;

			try {
				if (inProduction) {
				const fileMeta = files.map((f) => ({
					id: `${folderId}::${f.webkitRelativePath || f.name}`,
					name: f.name,
					size: f.size,
					type: f.type,
					relativePath: f.webkitRelativePath || f.name
				}));

				const attempt = await createUploadAttempt({
					userId: user?._id ?? "",
					guestEmail: user ? undefined : options?.uploadedBy,
					recipientEmails: options?.sendingEmail || [],
					files: fileMeta,
					note: options?.note,
					zipMerged: false
				});

				attemptIdLocal = attempt?._id || attemptIdRef.current;
				}
			} catch (e) {
				logger.error("Failed to create upload attempt", e);
			}

			try {
				const totalBytes = files.reduce((acc, f) => acc + f.size, 0);
				const uploadItems = [];

				for (const file of files) {
				const relativePath =
					file.webkitRelativePath || file.name;

				const totalChunks = Math.ceil(
					file.size / CHUNK_SIZE
				);

				const tasks = [];

				for (let i = 0; i < totalChunks; i++) {
					const start = i * CHUNK_SIZE;
					const end = Math.min(
						file.size,
						start + CHUNK_SIZE
					);

					const chunk = file.slice(start, end);

					tasks.push(async () => {
						const formData = new FormData();
						formData.append("chunk", chunk);
						const start = Date.now();
						await uploadChunkWithRetry(
							`${BASE_URL}/upload/folder-chunk`,
							{
								method: "POST",
								body: formData,
								signal:
									abortControllerRef.current.signal,
								headers: {
									"file-id": folderId,
									"chunk-number": i.toString(),
									"file-path": relativePath
								}
							}
						);

						const duration = (Date.now() - start) / 1000;
						const currentSpeed = (chunk.size * 8) / (duration * 1024 * 1024);

						uploadSpeedRef.current = uploadSpeedRef.current * 0.7 + currentSpeed * 0.3;

						setUploadSpeed(uploadSpeedRef.current);

						uploadedBytesRef.current += chunk.size;

						const pct = Math.min(
							100,
							Math.round(
							(uploadedBytesRef.current /
								totalBytes) *
								100
							)
						);

						if (typeof onProgress === "function")
							onProgress(pct);

						reportThrottledProgress(
							pct,
							attemptIdLocal
						);
					});
				}

				await runWithConcurrency(
					tasks,
					MAX_PARALLEL_CHUNKS
				);

				uploadItems.push({
					originalName: file.name,
					uploadedBy: user
					? user.email
					: options.uploadedBy,
					relativePath,
					size: file.size,
					userId: user?._id ?? "",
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
				}

				const response = await fetch(
				`${BASE_URL}/upload/folder-merge`,
				{
					method: "POST",
					headers: {
					"Content-Type": "application/json"
					},
					body: JSON.stringify({
					folderId,
					files: uploadItems,
					uploadedBy: user
						? user.email
						: options.uploadedBy,
					encrypted: options.encrypted || false,
					sendingEmail: options.sendingEmail || [],
					userId: user?._id ?? "",
					uniqueId: getOrCreateVisitorId(),
					createdAt: new Date().toISOString(),
					note: options?.note || "",
					expiresAt: options?.expiresAt || null,
					password: options?.password || "",
					isLocked: options?.isLocked || false,
					unlockTime: options?.unlockTime || null,
					requiredAccess: user
						? options?.requiredAccess
						: false
					})
				}
				);

				if (!response.ok) {
					const errorData = await response.json();
					throw new Error(
						errorData.message || "Merge failed"
					);
				}

				const data = await response.json();

				setUploads(data);

				const shareIds = Array.isArray(data?.fileIds)
				? data.fileIds
				: data?.folderId
				? [data.folderId]
				: [];

				reportUploadProgress(100, attemptIdLocal);

				await markUploadSuccess({
					shareIds,
					attemptId: attemptIdLocal
				});
				
			} catch (err) {
				logger.error("Upload failed", err);

				toast({
					title: "Error",
					description: err.message,
					variant: "distructive"
				});

				try {
					await markUploadFail({
						errorMessage:
						err.message || "Upload failed",
						attemptId: attemptIdLocal
					});
				} catch {
					logger.error(
						"Failed to mark upload failure"
					);
				}
			} finally {
				setUploading(false);
				uploadedBytesRef.current = 0;
				folderIdRef.current = null;
				stopUploadTimer();
			}
		},
		[
			user,
			createUploadAttempt,
			reportUploadProgress,
			reportThrottledProgress,
			markUploadSuccess,
			markUploadFail,
			isMaintenance,
			showMaintenanceToast,
			toast,
			timerRef,
			currentTime,
			uploadElapsedTime,
			uploadSpeed,
			uploadSpeedRef,
		]
	);

	const clearUpload = useCallback(() => {
		setUploads(null);
	}, []);

	const fetchRecentFolders = useCallback(
		(page = 1, limit = 10) => {
			if (user) {
				dispatch(fetchAllFolders({ page, limit }));
			} else {
				dispatch(
					fetchRecentFoldersByUniqueId(
						getOrCreateVisitorId()
					)
				);
			}
		},
		[user, dispatch]
	);

	const startUploadTimer = () => {
		uploadStartTimeRef.current = Date.now();
		setUploadElapsedTime(0);
		setCurrentTime(new Date());
		timerRef.current = setInterval(() => {
			setUploadElapsedTime(Math.floor((Date.now() - uploadStartTimeRef.current) / 1000));
			setCurrentTime(new Date());
		}, 1000);
	};
	
	const stopUploadTimer = () => {
		if (timerRef.current) {
			clearInterval(timerRef.current);
			timerRef.current = null;
		}
	};

	useEffect(() => {
		fetchRecentFolders(1, 10);
	}, [user, fetchRecentFolders]);

	useEffect(() => {
		if (error) {
			toast({
				title: "Error",
				description: error,
				variant: "destructive"
			});

			const timer = setTimeout(() => {
				dispatch(clearError());
			}, 3000);

			return () => clearTimeout(timer);
		}
	}, [error, dispatch, toast]);

	useEffect(() => {
		if (message) {
			toast({
				title: "Success",
				description: message,
				variant: "success"
			});

			const timer = setTimeout(() => {
				dispatch(clearMessage());
			}, 3000);

			return () => clearTimeout(timer);
		}
	}, [message, dispatch, toast]);

	/* ================= CONTEXT VALUE ================= */

	const value = useMemo(() => {
		return {
			uploadFolder,
			clearUpload,
			uploads,
			folderTree,
			fetchRecentFolders,

			createUploadAttempt,
			reportUploadProgress,
			markUploadSuccess,
			markUploadFail,

			cancelUpload,
			uploading,
			attemptId,
			getAttemptId,
			Speed: `${uploadSpeed.toFixed(2)} Mbps`,
			Elapsed: formatElapsed(uploadElapsedTime),
			CurrentTime: currentTime.toLocaleTimeString(),
		};
	}, [
		uploadFolder,
		clearUpload,
		uploads,
		folderTree,
		fetchRecentFolders,
		createUploadAttempt,
		reportUploadProgress,
		markUploadSuccess,
		markUploadFail,
		cancelUpload,
		uploading,
		attemptId,
		getAttemptId,
		uploadSpeed,
		uploadElapsedTime,
		currentTime,
		formatElapsed
		
	]);

	return (
		<FolderUploadContext.Provider value={value}>
		{children}
		</FolderUploadContext.Provider>
	);
};