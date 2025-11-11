import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useToast } from "./ToastingContext";
import { useAuth } from "./AuthContext";
import { streamZipLargeFiles } from "../utils/fileUtils";
import { BASE_URL, CHUNK_SIZE, getOrCreateVisitorId, inProduction, MAX_RETRIES } from "../config";
import logger from "../utils/logger.utils";
import { useDispatch, useSelector } from "react-redux";
import { fetchRecentUploads, fetchRecentUploadsByUniqueId } from "../store-slice/upload-slice";
import { emitUploadAttempt, emitUploadFail, emitUploadProgress, emitUploadSuccess } from '../utils/uploadEvents';
import { event } from "../utils/analytics";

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
	const { RecentUploads } = useSelector((state) => state.uploads);
	const dispatch = useDispatch();
	// 1. Add this at the top
	let wakeLock = null;

	const requestWakeLock = async () => {
		try {
			if ('wakeLock' in navigator) {
				wakeLock = await navigator.wakeLock.request('screen');
				logger.log("Screen Wake Lock acquired");

				// Re-acquire on visibility change (e.g., tab switch)
				document.addEventListener('visibilitychange', async () => {
					if (document.visibilityState === 'visible' && wakeLock?.released) {
						wakeLock = await navigator.wakeLock.request('screen');
					}
				});
			}
		} catch (err) {
			logger.error("Failed to acquire wake lock:", err);
		}
	};

	const releaseWakeLock = async () => {
		try {
			if (wakeLock) {
				await wakeLock.release();
				wakeLock = null;
				logger.log("Screen Wake Lock released");
			}
		} catch (err) {
			logger.error("Failed to release wake lock:", err);
		}
	};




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

    // === Utility: Upload Single Chunk with Retry ===
    const uploadChunkWithRetry = async (chunk, fileId, chunkNumber, totalChunks) => {
        const formData = new FormData();
        formData.append("chunk", chunk);

        let attempts = 0;
        while (attempts <= MAX_RETRIES) {
            try {
                await fetch(`${BASE_URL}/upload/upload-chunk`, {
                    method: "POST",
                    headers: {
                        "file-id": fileId,
                        "chunk-number": chunkNumber.toString(),
                        "total-chunks": totalChunks.toString(),
                    },
                    body: formData,
                });
                return; // success
            } catch (err) {
                attempts++;
                if (attempts > MAX_RETRIES) {
                    const message = err?.response?.data?.message || err.message;
                    toast("error", message);
                    setError(message);
					markUploadFail({ errorMessage: message });
                    throw err;
                }
                logger.warn(`Retrying chunk ${chunkNumber} (attempt ${attempts})`);
            }
        }
    };

    // === Main File Upload Handler ===
    const uploadFile = async (shareDetails) => {
        setUploading(true);
        setError(null);
        setUploadProgress(0);
		await requestWakeLock(); // ⬅️ acquire lock
        const {
            id,
			uploadedBy,
            file,
            note,
            sendingEmail,
            createdAt,
            expiresAt,
            downloadCount,
            encrypted,
            password,
            isLocked,
            unlockTime,
			deleteAfterDownload,
			deleteAfterFirstView,
			maxAccesses,
			inactivityDays,
			autoExtend,
			autoExtendThreshold,
			autoExtendBy,
			requiredAccess,
        } = shareDetails;

        try {
            let targetFile = file;

            if (encrypted) {
                const aesKey = await generateKey();
                const { encryptedBlob, iv } = await encryptFile(file, aesKey);
                const exportedKey = await crypto.subtle.exportKey("raw", aesKey);

                const base64Key = btoa(String.fromCharCode(...new Uint8Array(exportedKey)));
                const base64IV = btoa(String.fromCharCode(...iv));

                const encryptionMeta = {
                    key: base64Key,
                    iv: base64IV,
                };

                // You may want to send encryptionMeta with merge request if used later
                targetFile = encryptedBlob;
            }

            const totalChunks = Math.ceil(targetFile.size / CHUNK_SIZE);
            for (let chunkNumber = 0; chunkNumber < totalChunks; chunkNumber++) {
                const start = chunkNumber * CHUNK_SIZE;
                const end = Math.min(targetFile.size, start + CHUNK_SIZE);
                const chunk = targetFile.slice(start, end);

                await uploadChunkWithRetry(chunk, id, chunkNumber, totalChunks);
                const pct = Math.round(((chunkNumber + 1) / totalChunks) * 100);
                setUploadProgress(pct); // maintain legacy
                setFileProgresses(prev => ({ ...prev, [id]: pct }));
            }

            // === Merge after successful chunked upload ===
            const response = await fetch(`${BASE_URL}/upload/merge`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    fileId: id,
					uploadedBy: user ? user.email : uploadedBy,
                    size: targetFile.size,
                    filename: file.name,
                    fileType: file.type || "application/octet-stream",
                    note,
                    userId: user?._id ?? "",
					uniqueId:getOrCreateVisitorId(),
                    sendingEmail: sendingEmail || [],
					requiredAccess:user ? requiredAccess || false : false,
					...shareDetails,
                }),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || "Merge failed");
            }

            const { fileUrl, downloadUrl } = await response.json();
            // ensure 100% recorded
            setFileProgresses(prev => ({ ...prev, [id]: 100 }));
            return { fileUrl };
        } catch (err) {
            const message = err?.message || "Upload failed";
            toast("error", message);
            setError(message);
			markUploadFail({ errorMessage: message });
            return null;
        } finally {
            setUploading(false);
            clearProgresses();
			await releaseWakeLock();
			fetchRecentFiles();
        }
    };

    // === Zip and Merge Handler ===
    /* const handleMerge = async (selectedFiles) => {
        setUploading(true);
        setMergeProgress(1);
        try {
            const mergedFile = await streamZipLargeFiles(selectedFiles, setMergeProgress);
            return mergedFile;
        } catch (err) {
            const message = err?.message || "Failed to merge files";
            toast("error", message);
            setError(message);
            setUploading(false);
            setMergeProgress(0);
            return null;
		}finally{
			setMergeProgress(0);
		}
    }; */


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
            return progresses(); // fallback to merge/upload progress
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

    // Create an attempt at the start of a user-triggered upload
    const createUploadAttempt = useCallback(async ({ userId, guestEmail, recipientEmails, files, note, zipMerged }) => {
		if(!inProduction) return;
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
    }, [emitUploadAttempt,attemptIdRef,attemptId,setAttemptId]);
 
    const reportUploadProgress = useCallback(async (progress, overrideAttemptId) => {
		if(!inProduction) return;
        const id = overrideAttemptId || attemptIdRef.current;
		if (!id) return;
		emitUploadProgress({ attemptId: id, progress });
		try {
			await patchJSON(`${BASE_URL}/upload-attempts/${id}/progress`, { progress });
		} catch {
			logger.error('Failed to report upload progress');
		}
    }, [emitUploadProgress,patchJSON,attemptIdRef,attemptId,setAttemptId]);
 
    const markUploadSuccess = useCallback(async ({ shareIds = [], attemptId: overrideAttemptId } = {}) => {
		if(!inProduction) return;
		
		const id = overrideAttemptId || attemptIdRef.current;
		if (!id) return;
		const { attempt } = await patchJSON(`${BASE_URL}/upload-attempts/${id}/success`, { shareIds });
		emitUploadSuccess({ attempt });
		setAttemptId(null);
        attemptIdRef.current = null;
		return attempt;
    }, [emitUploadSuccess,attemptIdRef,attemptId,setAttemptId]);
 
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


	const GUploadFail = useCallback(({files,email, error})=>{
		try {
			event({
				action: "upload_fail",
				params: {
					guestEmail: user ? user.email : email,
					file_count: files.length,
					total_file_size_mb: ((files.reduce((acc, file) => acc + file.size, 0)) / (1024 * 1024)).toFixed(2),
					all_file_types: Array.from(new Set(files.map(f => f.type.split('/')[0]))).join(', '),
					error_message: error?.message || String(error),
				},
			});
		} catch (err) {
			logger.error('Failed to mark upload fail:', err);
		}
	},[event,logger]);
	const GUploadStart = useCallback(({files,email})=>{
		try {
			event({
				action: "upload_start",
				params: {
					guestEmail: user ? user.email : email,
					file_count: files.length,
					total_file_size_mb: ((files.reduce((acc, file) => acc + file.size, 0)) / (1024 * 1024)).toFixed(2),
					all_file_types: Array.from(new Set(files.map(f => f.type.split('/')[0]))).join(', '),
				},
			});
		} catch (error) {
			logger.error('Failed to mark upload start:', error);
		}
	},[event,logger]);
	const GUploadSuccess = useCallback(({files,email})=>{
		try {
			event({
				action: "upload_success",
				params: {
					guestEmail: user ? user.email : email,
					file_count: files.length,
					total_file_size_mb: ((files.reduce((acc, file) => acc + file.size, 0)) / (1024 * 1024)).toFixed(2),
					all_file_types: Array.from(new Set(files.map(f => f.type.split('/')[0]))).join(', '),
				},
			});
		} catch (error) {
			logger.error('Failed to mark upload success:', error);
		}
	},[event,logger])
	return (
		<UploadingContext.Provider
			value={{
				uploadFile,
				uploadChunks: uploadChunkWithRetry,
				// handleMerge,
				progresses,
				uploading,
				error,
				fileProgresses,
				getFileProgress,
				totalFilesProgress,
				fetchRecentFiles,


				// Zipping Files..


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



				GUploadFail,
				GUploadStart,
				GUploadSuccess,
			}}
		>
			{children}
		</UploadingContext.Provider>
      );
  };
export const useUploading = () => useContext(UploadingContext);
