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
import { useSettings } from "./SettingContext";
import { useToast } from "../hooks/use-toast";
import { isBrowser } from "../utils/browser";

const UploadingContext = createContext();

/* =========================
   🔹 API HELPER
========================= */
const formatElapsed = (seconds) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
};
const apiRequest = async (url, method = "GET", body = null) => {
	const token =
    localStorage.getItem("token") ||
    sessionStorage.getItem("token");

	const headers = {};
	if (token) {
		headers["Authorization"] = `Bearer ${token}`; // or use a custom header name if needed
	}
	const res = await fetch(url, {
		method,
		headers: { "Content-Type": "application/json", ...headers },
		body: body ? JSON.stringify(body) : null,
	});
	const data = await res.json();
	if (!res.ok) throw new Error(data?.message || "Request failed");
	return data;
};

/* =========================
   🔹 RESUME MANAGER
========================= */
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

/* =========================
   🔹 ENCRYPTION
========================= */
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

/* =========================
   🔹 CHUNK UPLOAD
========================= */
const uploadChunk = async ({ chunk, fileId, chunkNumber, totalChunks }) => {
	let attempts = 0;
	const token =
    localStorage.getItem("token") ||
    sessionStorage.getItem("token");

	const headers = {};
	if (token) {
		headers["Authorization"] = `Bearer ${token}`; // or use a custom header name if needed
	}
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
					...headers,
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

/* =========================
   🔹 MAIN PROVIDER
========================= */
export const UploadingProvider = ({ children }) => {
	const [uploadElapsedTime, setUploadElapsedTime] = useState(0);
	const [currentTime, setCurrentTime] = useState(new Date());
	const timerRef = useRef(null);
	const uploadStartTimeRef = useRef(null);
	const { Setting } = useSettings();
	const { user } = useAuth();
	const dispatch = useDispatch();
	const { toast } = useToast();
	const uploadSpeedRef = useRef(0);
	const [uploadSpeed, setUploadSpeed] = useState(0); // for UI (optional)
	const { RecentUploads, dropZoneFiles } = useSelector((s) => s.uploads);

	const [uploading, setUploading] = useState(false);
	const [uploadProgress, setUploadProgress] = useState(0);
	const [fileProgresses, setFileProgresses] = useState({});
	const [error, setError] = useState(null);

	const attemptIdRef = useRef(null);

	/* =========================
	   🔹 HELPERS
	========================= */
	const guardMaintenance = () => {
		if (Setting?.maintainanceMode?.isInMaintainance) {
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

	/* =========================
	   🔹 UPLOAD FILE
	========================= */
	const uploadFile = async (shareDetails) => {
		if (guardMaintenance()) return null;
		if (!timerRef.current) startUploadTimer(); // Only start if not already running

		setUploading(true);
		setError(null);

		try {
			const { file, encrypted } = shareDetails;

			let targetFile = file;
			if (encrypted) {
				const key = await generateKey();
				const enc = await encryptFile(file, key);
				targetFile = enc.file;
			}

			const totalChunks = Math.ceil(targetFile.size / CHUNK_SIZE);
			const fp = ResumeManager.getFingerprint(file);

			let fileId = shareDetails.id;
			const pending = ResumeManager.getPending(fp);
			if (pending?.fileId) fileId = pending.fileId;

			ResumeManager.ensure(fileId, fp, totalChunks);

			for (let i = 0; i < totalChunks; i++) {
				const chunk = targetFile.slice(
					i * CHUNK_SIZE,
					(i + 1) * CHUNK_SIZE
				);
				const start = Date.now();
				await uploadChunk({
					chunk,
					fileId,
					chunkNumber: i,
					totalChunks,
				});
				const duration = (Date.now() - start) / 1000;
				const currentSpeed = (chunk.size * 8) / (duration * 1024 * 1024);

				uploadSpeedRef.current = uploadSpeedRef.current * 0.7 + currentSpeed * 0.3;

				setUploadSpeed(uploadSpeedRef.current);

				ResumeManager.addChunk(fileId, i);

				const pct = Math.round(((i + 1) / totalChunks) * 100);
				setUploadProgress(pct);
				setFileProgresses((p) => ({ ...p, [fileId]: pct }));
			}

			const res = await apiRequest(`${BASE_URL}/upload/merge`, "POST", {
				...shareDetails,
				fileId,
				size: targetFile.size,
				filename: file.name,
				uniqueId: getOrCreateVisitorId(),
			});

			ResumeManager.clear(fileId);

			return res;
		} catch (err) {
			notifyError(err);
			return null;
		} finally {
			setUploading(false);
			setUploadProgress(0);
			setUploadSpeed(0);
			stopUploadTimer();
			dispatch(user ? fetchRecentUploads() : fetchRecentUploadsByUniqueId());
		}
	};

	/* =========================
	   🔹 ATTEMPTS API
	========================= */
	logger.info("Initializing UploadingContext with user:", user);
	const createUploadAttempt = async (payload) => {
		if (!inProduction) return;
		const { attempt } = await apiRequest(
			`${BASE_URL}/upload-attempts`,
			"POST",
			payload
		);
		attemptIdRef.current = attempt?._id;
		emitUploadAttempt({ attempt });
	};

	const markUploadSuccess = async () => {
		const id = attemptIdRef.current;
		if (!id) return;
		const { attempt } = await apiRequest(
			`${BASE_URL}/upload-attempts/${id}/success`,
			"PATCH"
		);
		emitUploadSuccess({ attempt });
		attemptIdRef.current = null;
	};

	const markUploadFail = async (errorMessage) => {
		const id = attemptIdRef.current;
		if (!id) return;
		const { attempt } = await apiRequest(
			`${BASE_URL}/upload-attempts/${id}/fail`,
			"PATCH",
			{ errorMessage }
		);
		emitUploadFail({ attempt });
		attemptIdRef.current = null;
	};

	/* =========================
	   🔹 FETCH FILES
	========================= */
	const fetchRecentFiles = useCallback(() => {
		dispatch(user ? fetchRecentUploads() : fetchRecentUploadsByUniqueId());
	}, [user]);

	const getDropZoneFiles = useCallback(() => {
		if (user) dispatch(fetchDropZoneFiles());
	}, [user]);
	useEffect(()=>{
		fetchRecentFiles?.();
	},[]);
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
	const getFileProgress = useMemo(() => (id) => fileProgresses[id] ?? 0, [fileProgresses]);
	const value = useMemo(
		() => ({
			uploadFile,
			uploading,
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