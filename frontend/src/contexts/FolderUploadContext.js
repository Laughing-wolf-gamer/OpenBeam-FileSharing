import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { BASE_URL, getOrCreateVisitorId, inProduction } from '../config';
import { useAuth } from './AuthContext';
import logger from '../utils/logger.utils';
import { useDispatch, useSelector } from 'react-redux';
import { clearError, clearMessage, fetchAllFolders, fetchRecentFoldersByUniqueId } from '../store-slice/upload-slice';
import { emitUploadAttempt, emitUploadFail, emitUploadProgress, emitUploadSuccess } from '../utils/uploadEvents';
import { useSettings } from './SettingContext';
import { useToast } from '../hooks/use-toast';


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



const FolderUploadContext = createContext();
export const useFolderUpload = () => useContext(FolderUploadContext);

const CHUNK_SIZE = 1 * 1024 * 1024;

export const FolderUploadProvider = ({ children }) => {
    const dispatch = useDispatch();
	const { Setting } = useSettings();
    const { folderTree, error, message } = useSelector(state => state.uploads);

	const [attemptId, setAttemptId] = useState(null);
	const attemptIdRef = useRef(null);
    const { toast } = useToast();
    const [uploads, setUploads] = useState(null);
    const { user } = useAuth();
	const createUploadAttempt = useCallback(async ({ userId, guestEmail, recipientEmails, files, note, zipMerged }) => {
		if (Setting?.maintainanceMode?.isInMaintainance) {
			toast({
				title: 'Error',
				description: 'Uploads are disabled during maintenance.',
				variant: 'error',
			});
			return null;
		}
		if(!inProduction) return;
		const payload = {
			userId,
			guestEmail,
			recipientEmails,
			files: (files || []).map((f) => ({ id: f.id, name: f.name, size: f.size, type: f.type })),
			note,
			zipMerged: !!zipMerged,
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
		if (Setting?.maintainanceMode?.isInMaintainance) {
			toast({
				title: 'Error',
				description: 'Uploads are disabled during maintenance.',
				variant: 'error',
			});
			return null;
		}
		if(!inProduction) return;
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
		if (Setting?.maintainanceMode?.isInMaintainance) {
			toast({
				title: 'Error',
				description: 'Uploads are disabled during maintenance.',
				variant: 'error',
			});
			return null;
		}
		if(!inProduction) return;
		const id = overrideAttemptId || attemptIdRef.current;
		logger.log('Marking upload success for attemptId:', id);
		if (!id) return;
		const { attempt } = await patchJSON(`${BASE_URL}/upload-attempts/${id}/success`, { shareIds });
		emitUploadSuccess({ attempt });
		setAttemptId(null);
		attemptIdRef.current = null;
		return attempt;
	}, [emitUploadSuccess,attemptIdRef,attemptId,setAttemptId,Setting]);
	
	const markUploadFail = useCallback(async ({ errorMessage, attemptId: overrideAttemptId }) => {
		if (Setting?.maintainanceMode?.isInMaintainance) {
			toast({
				title: 'Error',
				description: 'Uploads are disabled during maintenance.',
				variant: 'error',
			});
			return null;
		}
		if(!inProduction) return;
		const id = overrideAttemptId || attemptIdRef.current;
		if (!id) return;
		const { attempt } = await patchJSON(`${BASE_URL}/upload-attempts/${id}/fail`, { errorMessage });
		emitUploadFail({ attempt });
		setAttemptId(null);
		attemptIdRef.current = null;
		return attempt;
	}, [emitUploadFail,attemptIdRef,attemptId,setAttemptId,Setting]);
    // Optimized folder upload
    const uploadFolder = useCallback(async (files, options = {}, onProgress) => {
		if (Setting?.maintainanceMode?.isInMaintainance) {
			toast({
				title: 'Error',
				description: 'Uploads are disabled during maintenance.',
				variant: 'error',
			});
			return null;
		}
        const folderId = uuidv4();
        let attemptIdLocal = null;
        try {
            if (inProduction) {
                const fileMeta = Array.isArray(files)
                    ? files.map((f) => ({
                        id: `${folderId}::${f.webkitRelativePath || f.name}`,
                        name: f.name,
                        size: f.size,
                        type: f.type,
                        relativePath: f.webkitRelativePath || f.name,
                    }))
                    : [];
                const attempt = await createUploadAttempt({
                    userId: user?._id ?? '',
                    guestEmail: user ? undefined : options?.uploadedBy,
                    recipientEmails: options?.sendingEmail || [],
                    files: fileMeta,
                    note: options?.note,
                    zipMerged: false,
                    scope: 'folder',
                    folderId,
                    folderName: options?.folderName || options?.rootName,
                });
				logger.log('Created folder upload attempt:', attempt);
                attemptIdLocal = attempt?._id || attemptIdRef.current;
            }
        } catch (e) {
            logger.error('Failed to create folder upload attempt', e);
        }
        const uploadItems = [];
        let totalBytes = files.reduce((acc, f) => acc + f.size, 0);
        let uploadedBytes = 0;

        for (const file of files) {
            const relativePath = file.webkitRelativePath || file.name;
            const totalChunks = Math.ceil(file.size / CHUNK_SIZE);

            // Upload all chunks in parallel for this file
            const chunkUploadPromises = [];
            for (let i = 0; i < totalChunks; i++) {
                const start = i * CHUNK_SIZE;
                const end = Math.min(file.size, start + CHUNK_SIZE);
                const chunk = file.slice(start, end);

                const formData = new FormData();
                formData.append('chunk', chunk);

                chunkUploadPromises.push(
                    fetch(`${BASE_URL}/upload/folder-chunk`, {
                        method: 'POST',
                        body: formData,
                        headers: {
                            'file-id': folderId,
                            'chunk-number': i.toString(),
                            'file-path': relativePath,
                        },
                    }).then(() => {
                        uploadedBytes += chunk.size;
                        const pct = Math.round((uploadedBytes / totalBytes) * 100);
                        if (typeof onProgress === 'function') onProgress(pct);
                        // report attempt progress
                        reportUploadProgress(pct, attemptIdLocal).catch(()=>{});
                    }).catch(async (err) => {
                        logger.error(`Chunk upload failed for ${relativePath} chunk ${i}`, err);
                        await fetch(`${BASE_URL}/upload/folder-chunk`, {
                            method: 'POST',
                            headers: {
                                'file-id': folderId,
                                'file-path': relativePath,
                                'x-cancel': 'true',
                            },
                        });
                        throw new Error(`Failed to upload chunk ${i} of ${relativePath}`);
                    })
                );
            }
            // Wait for all chunks of this file to finish
            await Promise.all(chunkUploadPromises);

            uploadItems.push({
                originalName: file.name,
                uploadedBy: user ? user.email : options.uploadedBy,
                relativePath,
                size: file.size,
                userId: user?._id ?? "",
                createdAt: new Date().toISOString(),
                note: options?.note || '',
                expiresAt: options?.expiresAt || null,
                password: options?.password || '',
                isLocked: options?.isLocked || false,
                unlockTime: options?.unlockTime || null,
                sendingEmail: options?.sendingEmail || [],
                downloadCount: 0,
                encrypted: options?.encrypted || false,
				requiredAccess:user ? options?.requiredAccess : false,
				...options
            });
        }

        // Merge chunks and finalize upload
        const response = await fetch(`${BASE_URL}/upload/folder-merge`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                folderId,
                files: uploadItems,
                uploadedBy: user ? user.email : options.uploadedBy,
                encrypted: options.encrypted || false,
                sendingEmail: options.sendingEmail || [],
                userId: user?._id ?? "",
                uniqueId:getOrCreateVisitorId(),
                createdAt: new Date().toISOString(),
                note: options?.note || '',
                expiresAt: options?.expiresAt || null,
                password: options?.password || '',
                isLocked: options?.isLocked || false,
                unlockTime: options?.unlockTime || null,
                requiredAccess:user ? options?.requiredAccess : false,
            }),
        });
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.message || "Merge failed");
        }
        const data = await response.json();
        setUploads(data);
        const shareIds = Array.isArray(data?.fileIds) ? data.fileIds : (data?.folderId ? [data.folderId] : []);
        try {
            reportUploadProgress(100, attemptIdLocal);
            markUploadSuccess({ shareIds, attemptId: attemptIdLocal });
        } catch(errorData) {
			logger.error('Failed to mark upload success' + errorData.message);
			toast({
				title: 'Error',
				description: 'Failed to finalize upload attempt',
				variant: 'distructive',
			});
            try { markUploadFail({ errorMessage: errorData.message || "Finalization failed", attemptId: attemptIdLocal }); } catch(error) {logger.error('Failed to mark upload failure');}
		}
    }, [user,createUploadAttempt,attemptId,reportUploadProgress,markUploadSuccess,markUploadFail]);
    const clearUpload = useCallback(() => {
        setUploads(null);
    }, []);

    const fetchRecentFolders = useCallback((page = 1, limit = 10) => {
        if (user) {
            dispatch(fetchAllFolders({ page, limit }));
        }else{
			dispatch(fetchRecentFoldersByUniqueId(getOrCreateVisitorId()))
		}
    }, [user, dispatch]);

    useEffect(() => {
        fetchRecentFolders(1, 10);
    }, [user, fetchRecentFolders]);
	



    useEffect(() => {
        if (error) {
            toast({
                title: 'Error',
                description: error,
                variant: 'distructive',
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
                title: 'Success',
                description: message,
                variant: 'success',
            });
            const timer = setTimeout(() => {
                dispatch(clearMessage());
            }, 3000);
            return () => clearTimeout(timer);
        }
    }, [message, dispatch, toast]);

    return (
        <FolderUploadContext.Provider value={{
            uploadFolder,
            clearUpload,
            uploads,
            folderTree,
            fetchRecentFolders,


			// Attempts API for consumers
			createUploadAttempt,
			reportUploadProgress,
			markUploadSuccess,
			markUploadFail,
			// expose id utilities
			attemptId,
			getAttemptId: () => attemptIdRef.current,
        }}>
            {children}
        </FolderUploadContext.Provider>
    );
};
