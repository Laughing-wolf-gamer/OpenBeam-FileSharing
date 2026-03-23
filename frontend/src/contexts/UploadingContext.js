import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useToast } from "./ToastingContext";
import { useAuth } from "./AuthContext";
import { useDispatch, useSelector } from "react-redux";
import { BASE_URL, CHUNK_SIZE, getOrCreateVisitorId, inProduction, MAX_RETRIES } from "../config";
import { fetchDropZoneFiles, fetchRecentUploads, fetchRecentUploadsByUniqueId } from "../store-slice/upload-slice";
import { emitUploadAttempt, emitUploadFail, emitUploadProgress, emitUploadSuccess } from '../utils/uploadEvents';
import logger from "../utils/logger.utils";
import { useSettings } from "./SettingContext";
import { isBrowser } from "../utils/browser";

const postJSON = async (url, body, token) => {
	const res = await fetch(url, {
		method: 'POST',
		headers: {
		'Content-Type': 'application/json',
		...(token ? { Authorization: `Bearer ${token}` } : {}),
		},
		body: JSON.stringify(body),
	});
	const data = await res.json();
	if (!res.ok) throw new Error(data?.message || 'Request failed');
	return data;
};

const patchJSON = async (url, body, token) => {
	const res = await fetch(url, {
		method: 'PATCH',
		headers: {
			'Content-Type': 'application/json',
			...(token ? { Authorization: `Bearer ${token}` } : {}),
		},
		body: JSON.stringify(body),
	});
	const data = await res.json();
	if (!res.ok) throw new Error(data?.message || 'Request failed');
	return data;
};

const UploadingContext = createContext();

export const UploadingProvider = ({ children }) => {
	const {Setting} = useSettings();
	const { RecentUploads,dropZoneFiles } = useSelector((state) => state.uploads);
	const dispatch = useDispatch();
    const { toast } = useToast();
    const { user } = useAuth();
    const [error, setError] = useState(null);
    const [attemptId, setAttemptId] = useState(null);
    const attemptIdRef = useRef(null); // always-current id
    
    const [uploading, setUploading] = useState(false);
    const [mergeProgress, setMergeProgress] = useState(0);
    const [uploadProgress, setUploadProgress] = useState(0); // legacy global progress
    const [fileProgresses, setFileProgresses] = useState({}); // { fileId: percent }

    const generateKey = async () => {
        return crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]);
    };

    // === Utility: Encrypt File ===
    const encryptFile = async (file, key) => {
        const iv = crypto.getRandomValues(new Uint8Array(12)); // 96-bit nonce
        const contentBuffer = await file.arrayBuffer();

        const encryptedBuffer = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, contentBuffer);
        return {
            encryptedBlob: new Blob([iv, new Uint8Array(encryptedBuffer)]),
            iv,
        };
    };

    // ==== Resume store (localStorage) ====
    const RESUME_NS = 'ob:resume:v1';
    const loadResumeIndex = () => {
        try { return JSON.parse(localStorage.getItem(RESUME_NS) || '{"byId":{},"byFp":{}}'); }
        catch { return { byId: {}, byFp: {} }; }
    };
    const saveResumeIndex = (idx) => {
        try { localStorage.setItem(RESUME_NS, JSON.stringify(idx)); } catch {}
    };
    const fileFingerprint = (file) => `${file?.name || ''}::${file?.size || 0}::${file?.lastModified || 0}`;
    const getPendingByFingerprint = (fp) => {
        const idx = loadResumeIndex();
        const id = idx.byFp?.[fp];
        return id ? { fileId: id, ...(idx.byId?.[id] || {}) } : null;
    };
    const ensurePendingRecord = (fileId, fp, totalChunks) => {
        const idx = loadResumeIndex();
        idx.byId[fileId] = idx.byId[fileId] || { fingerprint: fp, totalChunks, uploadedChunks: [] };
        idx.byId[fileId].fingerprint = fp;
        idx.byId[fileId].totalChunks = totalChunks;
        idx.byFp[fp] = fileId;
        saveResumeIndex(idx);
    };
    const addUploadedChunkLocal = (fileId, chunkNumber) => {
        const idx = loadResumeIndex();
        if (!idx.byId[fileId]) return;
        const set = new Set(idx.byId[fileId].uploadedChunks || []);
        set.add(Number(chunkNumber));
        idx.byId[fileId].uploadedChunks = Array.from(set).sort((a, b) => a - b);
        saveResumeIndex(idx);
    };
    const clearPending = (fileId) => {
        const idx = loadResumeIndex();
        const fp = idx.byId?.[fileId]?.fingerprint;
        if (fp && idx.byFp?.[fp] === fileId) delete idx.byFp[fp];
        if (idx.byId?.[fileId]) delete idx.byId[fileId];
        saveResumeIndex(idx);
    };

    // Probe server for already uploaded chunks
    const fetchServerUploaded = async (fileId) => {
        try {
            const res = await fetch(`${BASE_URL}/upload/status?fileId=${encodeURIComponent(fileId)}`);
            if (!res.ok) return new Set();
            const data = await res.json();
            return new Set((data?.uploaded || []).map(Number));
        } catch {
            return new Set();
        }
    };

    // === Utility: Upload Single Chunk with Retry ===
    const uploadChunkWithRetry = async (chunk, fileId, chunkNumber, totalChunks) => {
		const formData = new FormData();
		formData.append("chunk", chunk);

		let attempts = 0;
		while (attempts <= MAX_RETRIES) {
			const ctrl = new AbortController();
			const timeout = setTimeout(() => ctrl.abort(), 60_000); // 60s per chunk
			try {
				const res = await fetch(`${BASE_URL}/upload/upload-chunk`, {
					method: "POST",
					headers: {
						"file-id": fileId,
						"chunk-number": String(chunkNumber),
						"total-chunks": String(totalChunks),
						"x-chunk-size": String(chunk.size),
					},
					body: formData,
					signal: ctrl.signal,
				});
				clearTimeout(timeout);
				if (!res.ok) {
					let data = {};
					try { data = await res.json(); } catch {}
					throw new Error(data?.message || `Chunk ${chunkNumber} upload failed (${res.status})`);
				}
				return; // success
			} catch (err) {
				logger.error(`Chunk ${chunkNumber} upload error:`, err);
				clearTimeout(timeout);
				// Map generic browser error to readable message
				const msg = /abort/i.test(err?.name)
					? 'Upload aborted'
					: (err?.message === 'Failed to fetch' || err?.message === 'Load failed')
					? 'Network error while uploading chunk'
					: err?.message || 'Chunk upload failed';

				attempts++;
				if (attempts > MAX_RETRIES) {
					notifyUserError(toast,err, `chunk-${chunkNumber}`);
					setError(formatUserError(err, `chunk-${chunkNumber}`).title);
					markUploadFail({ errorMessage: err?.message || 'Chunk upload failed' }).catch(() => {});
					throw err;
				}
				logger.error(`Retrying chunk ${chunkNumber} (attempt ${attempts}) — ${msg}`);
				await new Promise(r => setTimeout(r, 1000 * attempts)); // backoff
			}
		}
    };

    const uploadFile = async (shareDetails) => {
		if (Setting?.maintainanceMode?.isInMaintainance) {
			setError("Uploads are disabled during maintenance.");
			return null;
		}
        setUploading(true);
        setError(null);
        setUploadProgress(0);
        const {
            id,
            file,
            note,
            sendingEmail,
            encrypted,
            requiredAccess,
			userIdForUpload,
        } = shareDetails;

        try {
            let targetFile = file;

            if (encrypted) {
                const aesKey = await generateKey();
                const { encryptedBlob, iv } = await encryptFile(file, aesKey);
                const exportedKey = await crypto.subtle.exportKey("raw", aesKey);

                const base64Key = btoa(String.fromCharCode(...new Uint8Array(exportedKey)));
                const base64IV = btoa(String.fromCharCode(...iv));

                targetFile = encryptedBlob;
            }

            const totalChunks = Math.ceil(targetFile.size / CHUNK_SIZE);

            // Build resumable context
            const fp = fileFingerprint(file);
            // Prefer previous fileId for this file if present (resuming after reload)
            let fileIdUsed = shareDetails.id;
            const pending = getPendingByFingerprint(fp);
            if (pending?.fileId) fileIdUsed = pending.fileId;

            // Ensure resume record and merge with server state
            ensurePendingRecord(fileIdUsed, fp, totalChunks);
            const serverUploaded = await fetchServerUploaded(fileIdUsed);
            const localIdx = loadResumeIndex();
            const localUploaded = new Set(localIdx.byId?.[fileIdUsed]?.uploadedChunks || []);
            // Union of server and local
            const uploadedSet = new Set([...serverUploaded, ...localUploaded]);

            for (let chunkNumber = 0; chunkNumber < totalChunks; chunkNumber++) {
                if (uploadedSet.has(chunkNumber)) {
                    // Skip already uploaded chunk
                    const pct = Math.round(((chunkNumber + 1) / totalChunks) * 100);
                    setUploadProgress(pct);
                    setFileProgresses(prev => ({ ...prev, [shareDetails.id]: pct }));
                    continue;
                }

                const start = chunkNumber * CHUNK_SIZE;
                const end = Math.min(targetFile.size, start + CHUNK_SIZE);
                const chunk = targetFile.slice(start, end);

                await uploadChunkWithRetry(chunk, fileIdUsed, chunkNumber, totalChunks);

                // Mark chunk complete (persist)
                uploadedSet.add(chunkNumber);
                addUploadedChunkLocal(fileIdUsed, chunkNumber);

                const pct = Math.round(((chunkNumber + 1) / totalChunks) * 100);
                setUploadProgress(pct);
                setFileProgresses(prev => ({ ...prev, [shareDetails.id]: pct }));
            }

            const receiverUserId = userIdForUpload || (user?._id ?? null);
            const senderUserId = user?._id ?? null;
            const uploadedByStr = user ? (user.email || user.username || '') : (shareDetails.uploadedBy || '');
            const response = await fetch(`${BASE_URL}/upload/merge`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    ...shareDetails,
                    fileId: fileIdUsed,            // <-- use resumable session id
                    uploadedBy: uploadedByStr,
                    size: targetFile.size,
                    originalSize: file.size,
                    filename: file.name,
                    fileType: file.type || "application/octet-stream",
                    note,
                    userId: receiverUserId,
                    dropZoneProxyUserId: senderUserId,
                    uniqueId: getOrCreateVisitorId(),
                    sendingEmail: sendingEmail || [],
                    requiredAccess: user ? (requiredAccess || false) : false,
                }),
            });

            if (!response.ok) {
				logger.error('Merge response not ok', response.status);
                let errorData = {};
                try { errorData = await response.json(); } catch (error) {logger.error('Parsing error response failed', error);}
                const serverMessage = errorData?.message || `Merge failed (${response.status})`;
                const wrap = new Error(serverMessage);
                notifyUserError(toast,wrap, 'merge');
                throw wrap;
            }

            const { fileUrl, fileId } = await response.json();
            clearPending(fileIdUsed); // cleanup resume state after success
            setFileProgresses(prev => ({ ...prev, [shareDetails.id]: 100 }));
            return { fileUrl, fileId: fileId || fileIdUsed };
        } catch (err) {
			logger.error('Upload failed:', err);
            notifyUserError(toast,err, 'upload');
            setError(formatUserError(err, 'upload').title);
            markUploadFail({ errorMessage: err?.message || 'Upload failed' });
            return null;
        } finally {
            setUploading(false);
            clearProgresses();
			fetchRecentFiles();
        }
    };
    const clearProgresses = ()=>{
        setUploadProgress(0);
        setMergeProgress(0);
    }

    useEffect(()=>{
        if(error){
            const timer = setTimeout(() => {
                setError(null);
            },2000)
            return ()=> {
                clearTimeout(timer);
            }
        }
    },[error])
    const progresses = () => {
        return Math.max(mergeProgress, uploadProgress);
    };
    const totalFilesProgress = (fileIds = null) => {
        const arr = fileIds
            ? fileIds.map(id => Number(fileProgresses[id])).filter(v => Number.isFinite(v))
            : Object.values(fileProgresses).map(Number).filter(v => Number.isFinite(v));

        if (arr.length === 0) {
            return progresses();
        }

        const avg = Math.round(arr.reduce((s, v) => s + v, 0) / arr.length);
        return Math.max(0, Math.min(100, avg));
    };
    const getFileProgress = (id) => fileProgresses[id] ?? 0;


	const fetchRecentFiles = useCallback(()=>{
		if(user){
			dispatch(fetchRecentUploads());
		}else{
			dispatch(fetchRecentUploadsByUniqueId())
		}
	}, [dispatch, user]);


	useEffect(()=>{
		fetchRecentFiles?.();
	},[user])
	const getDropZoneFiles = useCallback(async()=>{
		if(user){
			dispatch(fetchDropZoneFiles());
		}
	},[dispatch,fetchDropZoneFiles, user]);
	// === Upload Multiple Files ===
    const createUploadAttempt = useCallback(async ({ userId, guestEmail, recipientEmails, files, note, zipMerged }) => {
		if(!inProduction) return;
		if (Setting?.maintainanceMode?.isInMaintainance) {
			setError("Uploads are disabled during maintenance.");
			return null;
		}
		const payload = {
			userId,
			guestEmail,
			recipientEmails,
			files: (files || []).map((f) => ({ id: f.id, name: f.name, size: f.size, type: f.type })),
			note,
			zipMerged: !!zipMerged,
			scope: 'file',
			userAgent: navigator.userAgent,
		};
		const { attempt } = await postJSON(`${BASE_URL}/upload-attempts`, payload);
		const id = attempt?._id || null;
		setAttemptId(id);
		attemptIdRef.current = id;
		emitUploadAttempt({ attempt });
        return attempt; // let callers use id immediately
    }, [emitUploadAttempt,attemptIdRef,attemptId,setAttemptId,Setting]);
 
    const reportUploadProgress = useCallback(async (progress,overrideAttemptId) => {
		if(!inProduction) return;
		if (Setting?.maintainanceMode?.isInMaintainance) {
			setError("Uploads are disabled during maintenance.");
			return null;
		}
		logger.debug('Reporting upload progress', { progress, attemptId:  overrideAttemptId || attemptIdRef.current });
        const id = overrideAttemptId || attemptIdRef.current;
		if (!id) return;
		emitUploadProgress({ attemptId: id, progress });
		try {
			await patchJSON(`${BASE_URL}/upload-attempts/${id}/progress`, { progress });
		} catch {
			logger.error('Failed to report upload progress');
		}
    }, [emitUploadProgress,attemptIdRef,attemptId,setAttemptId,Setting]);
 
    const markUploadSuccess = useCallback(async ({ shareIds = [], attemptId: overrideAttemptId } = {}) => {
		if(!inProduction) return;
		if (Setting?.maintainanceMode?.isInMaintainance) {
			setError("Uploads are disabled during maintenance.");
			return null;
		}
		const id = overrideAttemptId || attemptIdRef.current;
		if (!id) return;
		const { attempt } = await patchJSON(`${BASE_URL}/upload-attempts/${id}/success`, { shareIds });
		emitUploadSuccess({ attempt });
		setAttemptId(null);
        attemptIdRef.current = null;
		return attempt;
    }, [emitUploadSuccess,attemptIdRef,attemptId,setAttemptId,Setting]);
 
    const markUploadFail = useCallback(async ({ errorMessage, attemptId: overrideAttemptId }) => {
		if(!inProduction) return;
		const id = overrideAttemptId || attemptIdRef.current;
		if (!id) return;
		const { attempt } = await patchJSON(`${BASE_URL}/upload-attempts/${id}/fail`, { errorMessage });
		emitUploadFail({ attempt });
		setAttemptId(null);
		attemptIdRef.current = null;
		return attempt;
    }, [emitUploadFail,attemptIdRef,attemptId,setAttemptId]);
	const runAsUploading = useCallback(async (task) => {
        setUploading(true);
        try {
            return await task();
        } finally {
            setUploading(false);
        }
    }, []);
	useEffect(() => {
		if(!isBrowser) return;
		if(!inProduction) return;
        const shouldFailAttempt = () => {
            // Only act if there's an active attempt and we were uploading
            const id = attemptIdRef.current;
            if (!id) return false;
            return !!uploading;
        };

        const handleBeforeUnload = () => {
            if (shouldFailAttempt()) {
                // Fire-and-forget; best effort before unload
                try {
                    navigator.sendBeacon?.(
                        `${BASE_URL}/upload-attempts/${attemptIdRef.current}/fail`,
                        new Blob([JSON.stringify({ errorMessage: 'Upload interrupted: page unload' })], { type: 'application/json' })
                    );
                } catch {
                    // Fallback to async call (may not complete)
                    markUploadFail({ errorMessage: 'Upload interrupted: page unload' }).catch(() => {});
                }
            }
        };

        const handleVisibilityChange = () => {
            // If tab goes hidden while still uploading, we mark fail to avoid hanging attempts.
            if (document.visibilityState === 'hidden' && shouldFailAttempt()) {
                markUploadFail({ errorMessage: 'Upload interrupted: tab hidden' }).catch(() => {});
            }
        };

        window.addEventListener('beforeunload', handleBeforeUnload);
        document.addEventListener('visibilitychange', handleVisibilityChange);
        return () => {
            window.removeEventListener('beforeunload', handleBeforeUnload);
            document.removeEventListener('visibilitychange', handleVisibilityChange);
        };
    }, [uploading, markUploadFail]);
	const ctxValue = useMemo(() => ({
		uploadFile,
		uploadChunks: uploadChunkWithRetry,
		progresses,
		uploading,
		error,
		fileProgresses,
		getFileProgress,
		totalFilesProgress,
		fetchRecentFiles,

		// uploads files.
		RecentUploads,

		// Attempts API for consumers
		createUploadAttempt,
		reportUploadProgress,
		markUploadSuccess,
		markUploadFail,

		// expose id utilities
		attemptId,
		getAttemptId: () => attemptIdRef.current,

		dropZoneFiles,
		getDropZoneFiles,
		// Expose helper to mark tasks as uploading
        runAsUploading,
	}), [
		uploadFile,
		uploadChunkWithRetry,
		progresses,
		uploading,
		error,
		fileProgresses,
		getFileProgress,
		totalFilesProgress,
		fetchRecentFiles,
		RecentUploads,
		createUploadAttempt,
		reportUploadProgress,
		markUploadSuccess,
		markUploadFail,
		attemptId,
		dropZoneFiles,
		getDropZoneFiles,
		runAsUploading
	]);
	return (
		<UploadingContext.Provider
			value={ctxValue}
		>
			{children}
		</UploadingContext.Provider>
	);
};
export const useUploading = () => useContext(UploadingContext);

const formatUserError = (err, context = 'upload') => {
	const raw = String(err?.message || err || '');
	const isTimeout = /abort|timeout/i.test(err?.name) || /timeout/i.test(raw);
	const isNetwork = raw === 'Failed to fetch' || raw === 'Load failed' || /network/i.test(raw);
	const isServer = /^(\w|\s)*\(\d{3}\)$/.test(raw) || /Merge failed|Chunk .* failed|Request failed/i.test(raw);

	// Short advice for users
	if (isTimeout) {
		return { title: 'Connection timed out', tip: 'Please retry. Large files can take time. Keep this tab open.', code: `TIMEOUT|${context}` };
	}
	if (isNetwork) {
		return { title: 'Network error', tip: 'Check your internet and VPN. If possible, switch to a stable connection.', code: `NETWORK|${context}` };
	}
	if (isServer) {
		return { title: 'Server error', tip: 'Please retry in a minute. If it continues, contact support.', code: `SERVER|${context}` };
	}
	return { title: 'Unexpected error', tip: 'Please retry. If it persists, contact support.', code: `UNKNOWN|${context}` };
};

// Wrap toast+log into one helper
const notifyUserError = (toast,err, context) => {
	const info = formatUserError(err, context);
	// User-facing toast
	toast('error', `${info.title}. ${info.tip} [${info.code}]`);
	// Dev log with raw error for debugging
	logger.error(`[${info.code}]`, err?.message || err, { name: err?.name });
};
