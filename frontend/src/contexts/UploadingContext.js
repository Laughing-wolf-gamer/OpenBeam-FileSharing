import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useToast } from "./ToastingContext";
import { useAuth } from "./AuthContext";
import { useDispatch, useSelector } from "react-redux";
import { BASE_URL, CHUNK_SIZE, getOrCreateVisitorId, inProduction, MAX_RETRIES } from "../config";
import { fetchDropZoneFiles, fetchRecentUploads, fetchRecentUploadsByUniqueId } from "../store-slice/upload-slice";
import { emitUploadAttempt, emitUploadFail, emitUploadProgress, emitUploadSuccess } from '../utils/uploadEvents';
import logger from "../utils/logger.utils";
import { useSettings } from "./SettingContext";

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
                        "x-chunk-size": chunk.size.toString(),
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
                logger.error(`Retrying chunk ${chunkNumber} (attempt ${attempts})`);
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
            // uploadedBy,  // derive correctly below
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
            for (let chunkNumber = 0; chunkNumber < totalChunks; chunkNumber++) {
                const start = chunkNumber * CHUNK_SIZE;
                const end = Math.min(targetFile.size, start + CHUNK_SIZE);
                const chunk = targetFile.slice(start, end);

                await uploadChunkWithRetry(chunk, id, chunkNumber, totalChunks);
                const pct = Math.round(((chunkNumber + 1) / totalChunks) * 100);
                setUploadProgress(pct); // maintain legacy
                setFileProgresses(prev => ({ ...prev, [id]: pct }));
            }

            const receiverUserId = userIdForUpload || (user?._id ?? null); // receiver (ownerId for DropZone)
			logger.log("receiverUserId:",receiverUserId,userIdForUpload);
            const senderUserId = user?._id ?? null; // logged-in sender (if any)
            const uploadedByStr = user ? (user.email || user.username || '') : (shareDetails.uploadedBy || '');
			logger.log("senderUserId:",senderUserId,user);
            const response = await fetch(`${BASE_URL}/upload/merge`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    ...shareDetails,
                    fileId: id,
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
 
    const reportUploadProgress = useCallback(async (progress, overrideAttemptId) => {
		if(!inProduction) return;
		if (Setting?.maintainanceMode?.isInMaintainance) {
			setError("Uploads are disabled during maintenance.");
			return null;
		}
        const id = overrideAttemptId || attemptIdRef.current;
		if (!id) return;
		emitUploadProgress({ attemptId: id, progress });
		try {
			await patchJSON(`${BASE_URL}/upload-attempts/${id}/progress`, { progress });
		} catch {
			logger.error('Failed to report upload progress');
		}
    }, [emitUploadProgress,patchJSON,attemptIdRef,attemptId,setAttemptId,Setting]);
 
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

			}}
		>
			{children}
		</UploadingContext.Provider>
	);
};
export const useUploading = () => useContext(UploadingContext);
