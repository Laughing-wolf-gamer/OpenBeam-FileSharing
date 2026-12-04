import { attributionHeaders } from '../utils/visitorAttribution';
import { trackConversion } from '../utils/analytics';
import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { useAuth } from "./AuthContext";
import { useDispatch, useSelector } from "react-redux";
import {
	BASE_URL,
	CHUNK_SIZE,
	getOrCreateVisitorId,
	inProduction,
	MAX_RETRIES,
} from "../config";
import {
	fetchDropZoneFiles,
	fetchRecentUploads,
	fetchRecentUploadsByUniqueId,
} from "../store-slice/upload-slice";
import {
	emitUploadAttempt,
	emitUploadFail,
	emitUploadProgress,
	emitUploadSuccess,
} from "../utils/uploadEvents";
import logger from "../utils/logger.utils";
import { useToast } from "../hooks/use-toast";
import { isBrowser } from "../utils/browser";
import { useData } from "./DataContext";
import { uploadPendingChunks } from "../utils/uploadPendingChunks";

const UploadingContext = createContext();
const formatElapsed = (seconds) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
};
const apiRequest = async (url, method = "GET", body = null) => {
	const token =
    localStorage.getItem("token") ||
    sessionStorage.getItem("token");

	const headers = url.endsWith('/upload-attempts') ? await attributionHeaders() : {};
	if (token) {
		headers["Authorization"] = `Bearer ${token}`; // or use a custom header name if needed
		headers['Cache-Control'] = 'no-cache, must-revalidate, proxy-revalidate';
	}
	logger.info(`API Request: ${method} ${url}`);
	const res = await fetch(url, {
		method,
		headers: { "Content-Type": "application/json", ...headers },
		body: body ? JSON.stringify(body) : null,
		keepalive: /\/upload-attempts\/[^/]+\/(success|fail)$/.test(url),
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

const RESUME_NS = "ob:resume:v1";

const ResumeManager = {
	load() {
		try {
			return JSON.parse(localStorage.getItem(RESUME_NS) || '{"byId":{},"byFp":{}}');
		} catch {
			return { byId: {}, byFp: {} };
		}
	},
	save(data) {
		try {
			localStorage.setItem(RESUME_NS, JSON.stringify(data));
		} catch {}
	},
	getFingerprint(file) {
		return `${file.name}::${file.size}::${file.lastModified}`;
	},
	getPending(fp) {
		const idx = this.load();
		const id = idx.byFp?.[fp];
		return id ? { fileId: id, ...(idx.byId?.[id] || {}) } : null;
	},
	ensure(fileId, fp, totalChunks) {
		const idx = this.load();
		idx.byId[fileId] = idx.byId[fileId] || { uploadedChunks: [] };
		idx.byId[fileId].fingerprint = fp;
		idx.byId[fileId].totalChunks = totalChunks;
		idx.byFp[fp] = fileId;
		this.save(idx);
	},
	addChunk(fileId, chunkNumber) {
		const idx = this.load();
		const set = new Set(idx.byId[fileId]?.uploadedChunks || []);
		set.add(chunkNumber);
		idx.byId[fileId].uploadedChunks = [...set];
		this.save(idx);
	},
	clear(fileId) {
		const idx = this.load();
		const fp = idx.byId[fileId]?.fingerprint;
		delete idx.byId[fileId];
		if (fp) delete idx.byFp[fp];
		this.save(idx);
	},
};

const generateKey = () =>
crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, [
	"encrypt",
	"decrypt",
]);

const encryptFile = async (file, key) => {
	const iv = crypto.getRandomValues(new Uint8Array(12));
	const buffer = await file.arrayBuffer();
	const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, buffer);

	return {
		file: new Blob([iv, new Uint8Array(encrypted)]),
	};
};

const uploadChunk = async ({ chunk, fileId, chunkNumber, totalChunks }) => {
	let attempts = 0;
	while (attempts <= MAX_RETRIES) {
		try {
			const formData = new FormData();
			formData.append("chunk", chunk);

			const res = await fetch(`${BASE_URL}/upload/upload-chunk`, {
				method: "POST",
				headers: {
					"file-id": fileId,
					"chunk-number": chunkNumber,
					"total-chunks": totalChunks,
				},
				body: formData,
			});

			if (!res.ok) throw new Error(`Chunk ${chunkNumber} failed`);
			return;
		} catch (err) {
			attempts++;
			if (attempts > MAX_RETRIES) throw err;
			await new Promise((r) => setTimeout(r, attempts * 1000));
		}
	}
};
export const UploadingProvider = ({ children }) => {
	const [uploadElapsedTime, setUploadElapsedTime] = useState(0);
	const [currentTime, setCurrentTime] = useState(new Date());
	const timerRef = useRef(null);
	const uploadStartTimeRef = useRef(null);
	const { Setting } = useData();
	const { user } = useAuth();
	const dispatch = useDispatch();
	const { toast } = useToast();
	const [uploadSpeed, setUploadSpeed] = useState(0);
	const { RecentUploads, dropZoneFiles,isLoading } = useSelector((s) => s.uploads);

	const [uploading, setUploading] = useState(false);
	const [uploadProgress, setUploadProgress] = useState(0);
	const [fileProgresses, setFileProgresses] = useState({});
	const [error, setError] = useState(null);

	const attemptIdRef = useRef(null);
	const attemptProgressRef = useRef(null);

	const reportProgress = (attemptId, fileId, bytes) => {
		const attempt = attemptProgressRef.current;
		if (!attempt || attempt.id !== attemptId || !attempt.totalBytes) return;

		attempt.fileBytes.set(fileId, bytes);
		const uploadedBytes = Array.from(attempt.fileBytes.values()).reduce((sum, size) => sum + size, 0);
		const progress = Math.min(99, Math.floor(uploadedBytes / attempt.totalBytes * 100));
		if (progress <= attempt.progress) return;

		attempt.progress = progress;
		emitUploadProgress({ attemptId, progress });
		void apiRequest(`${BASE_URL}/upload-attempts/${attemptId}/progress`, "PATCH", {
			progress,
			uniqueId: attempt.uniqueId,
		}).catch((err) => logger.warn("Could not record upload progress", err));
	};
	const guardMaintenance = () => {
		if (Setting?.maintainanceMode?.isInMaintainance) {
			toast({
				title: 'Uploads disabled',
				description: 'Uploads are disabled during maintenance. Sorry for the inconvenience.',
				variant: 'warning',
			});
			setError("Uploads disabled (maintenance)");
			return true;
		}
		return false;
	};

	const notifyError = (err) => {
		toast({
			title: "Upload failed",
			description: err.message,
			variant: "destructive",
		});
		logger.error(err);
	};


	// Helper to get already uploaded chunks for a file
	const getUploadedChunks = (fileId, fp, totalChunks) => {
		const pending = ResumeManager.getPending(fp);
		if (pending && pending.uploadedChunks) {
			return new Set(pending.uploadedChunks);
		}
		return new Set();
	};

	const uploadFile = async (shareDetails) => {
		return resumeUploadFile(shareDetails.file, shareDetails.id, shareDetails);
	};

	// New: Resume upload from partial state
	const resumeUploadFile = async (file, fileId, shareDetails = {}) => {
		const attemptId = attemptIdRef.current;
		if (guardMaintenance()) return null;
		if (!timerRef.current) startUploadTimer();

		setUploading(true);
		setError(null);

		try {
			let targetFile = file;
			if (shareDetails.encrypted) {
				const key = await generateKey();
				const enc = await encryptFile(file, key);
				targetFile = enc.file;
			}

			const totalChunks = Math.ceil(targetFile.size / CHUNK_SIZE);
			const attemptProgress = attemptProgressRef.current;
			if (attemptProgress?.id === attemptId && attemptProgress.singleArchive) {
				attemptProgress.totalBytes = targetFile.size;
			}
			const fp = ResumeManager.getFingerprint(file);

			// Use provided fileId or from pending
			let realFileId = fileId;
			const pending = ResumeManager.getPending(fp);
			if (pending?.fileId) realFileId = pending.fileId;

			ResumeManager.ensure(realFileId, fp, totalChunks);

			// Get already uploaded chunks
			const uploadedChunksSet = getUploadedChunks(realFileId, fp, totalChunks);

			// Set progress state to reflect already uploaded chunks
			const alreadyUploaded = uploadedChunksSet.size;
			let uploadedBytes = Array.from(uploadedChunksSet).reduce((sum, chunkNumber) => {
				const remaining = targetFile.size - chunkNumber * CHUNK_SIZE;
				return sum + Math.max(0, Math.min(CHUNK_SIZE, remaining));
			}, 0);
			reportProgress(attemptId, realFileId, uploadedBytes);
			const pct = totalChunks ? Math.round((alreadyUploaded / totalChunks) * 100) : 0;
			setUploadProgress(pct);
			setFileProgresses((p) => ({ ...p, [realFileId]: pct }));

			// Start timer from 0 or keep running
			if (!timerRef.current) startUploadTimer();

			const transferStartedAt = performance.now();
			let transferredBytes = 0;
			await uploadPendingChunks(totalChunks, uploadedChunksSet, async (chunkNumber) => {
				const offset = chunkNumber * CHUNK_SIZE;
				const chunk = targetFile.slice(offset, offset + CHUNK_SIZE);
				await uploadChunk({
					chunk,
					fileId: realFileId,
					chunkNumber,
					totalChunks,
				});

				ResumeManager.addChunk(realFileId, chunkNumber);
				uploadedChunksSet.add(chunkNumber);
				transferredBytes += chunk.size;
				uploadedBytes += chunk.size;
				reportProgress(attemptId, realFileId, uploadedBytes);
				const duration = (performance.now() - transferStartedAt) / 1000;
				if (duration > 0) setUploadSpeed((transferredBytes * 8) / (duration * 1024 * 1024));

				const progress = Math.round((uploadedChunksSet.size / totalChunks) * 100);
				setUploadProgress(progress);
				setFileProgresses((p) => ({ ...p, [realFileId]: progress }));
			});

			const res = await apiRequest(`${BASE_URL}/upload/merge`, "POST", {
				fileId: realFileId,
				userId: user?._id,
				size: targetFile.size,
				filename: file.name,
				uniqueId: getOrCreateVisitorId(),
				...shareDetails,
				attemptId,
			});

			if (res?.fileUrl) trackConversion('share_link_created', realFileId);
			ResumeManager.clear(realFileId);
			return res;
		} catch (err) {
			notifyError(err);
			await markUploadFail({ errorMessage: err?.message, attemptId });
			return null;
		} finally {
			setUploading(false);
			setUploadProgress(0);
			setUploadSpeed(0);
			stopUploadTimer();
		}
	};


	const createUploadAttempt = async (payload, options = {}) => {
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
		const data = await apiRequest(
			`${BASE_URL}/upload-attempts`,
			"POST",
			finalPayload
		);
		const attempt = data?.attempt;
		if (attempt?._id) {
			attemptIdRef.current = attempt._id;
			attemptProgressRef.current = {
				id: attempt._id,
				uniqueId,
				totalBytes: attempt.totalBytes,
				singleArchive: attempt.uploadAsSingleArchive,
				fileBytes: new Map(),
				progress: 0,
			};
			emitUploadAttempt({ attempt });
		}
		return data;
	};

	const markUploadSuccess = async ({ shareIds } = {}) => {
		if (user && shareIds?.length) dispatch(fetchRecentUploads());
		const id = attemptIdRef.current;
		if (!id) return;
		try {
			const { attempt, conversionRecorded } = await apiRequest(
				`${BASE_URL}/upload-attempts/${id}/success`,
				"PATCH",
				{ shareIds, uniqueId: attemptProgressRef.current?.uniqueId || getOrCreateVisitorId() },
			);
			emitUploadSuccess({ attempt, conversionRecorded });
		} catch (err) {
			logger.warn("Could not record upload completion", err);
		} finally {
			if (attemptIdRef.current === id) attemptIdRef.current = null;
		}
	};

	const markUploadFail = async ({ errorMessage, attemptId: id = attemptIdRef.current } = {}) => {
		if (!id) return;
		try {
			const { attempt } = await apiRequest(
				`${BASE_URL}/upload-attempts/${id}/fail`,
				"PATCH",
				{ errorMessage, uniqueId: attemptProgressRef.current?.uniqueId || getOrCreateVisitorId() },
			);
			emitUploadFail({ attempt });
		} catch (err) {
			logger.warn("Could not record upload failure", err);
		} finally {
			if (attemptIdRef.current === id) attemptIdRef.current = null;
		}
	};

	const fetchRecentFiles = () => {
		if(user){
			dispatch(fetchRecentUploads());
		}else{
			dispatch(fetchRecentUploadsByUniqueId());
		}
	}

	const getDropZoneFiles = useCallback(() => {
		if (user) dispatch(fetchDropZoneFiles());
	}, [user]);
	useEffect(()=>{
		fetchRecentFiles?.();
	},[user]);
	const runAsUploading = useCallback(async (task) => {
        setUploading(true);
        try {
            return await task();
        } finally {
            setUploading(false);
        }
    }, []);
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
	const getFileProgress = useMemo(() => (id) => fileProgresses[id] ?? 0, [fileProgresses]);

	const value = useMemo(
		() => ({
			uploadFile,
			resumeUploadFile, // Expose for resume
			uploading,
			isLoading,
			error,
			uploadProgress,
			fileProgresses,
			fetchRecentFiles,
			RecentUploads,
			dropZoneFiles,
			getDropZoneFiles,
			createUploadAttempt,
			getFileProgress,
			markUploadSuccess,
			markUploadFail,
			runAsUploading,
			Speed: `${uploadSpeed.toFixed(2)} Mbps`,
			Elapsed: formatElapsed(uploadElapsedTime),
			CurrentTime: currentTime.toLocaleTimeString(),
		}),
		[
			user,
			uploading,
			error,
			uploadProgress,
			fileProgresses,
			RecentUploads,
			dropZoneFiles,
			runAsUploading,
			getFileProgress,
			uploadSpeed,
			uploadElapsedTime,
			currentTime,
			isLoading,
			formatElapsed
		]
	);

	return (
		<UploadingContext.Provider value={value}>
			{children}
		</UploadingContext.Provider>
	);
};

export const useUploading = () => useContext(UploadingContext);
