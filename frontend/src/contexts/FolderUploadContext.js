import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { BASE_URL, getOrCreateVisitorId } from '../config';
import { useAuth } from './AuthContext';
import logger from '../utils/logger.utils';
import { useDispatch, useSelector } from 'react-redux';
import { clearError, clearMessage, fetchAllFolders, fetchRecentFoldersByUniqueId } from '../store-slice/upload-slice';
import { useToast } from './ToastingContext';

const FolderUploadContext = createContext();
export const useFolderUpload = () => useContext(FolderUploadContext);

const CHUNK_SIZE = 1 * 1024 * 1024; // 1MB

export const FolderUploadProvider = ({ children }) => {
    const { folderTree, error, message } = useSelector(state => state.uploads);
    const dispatch = useDispatch();
    const { toast } = useToast();
    const [uploads, setUploads] = useState(null);
    const { user } = useAuth();

    // Optimized folder upload
    const uploadFolder = useCallback(async (files, options = {}, onProgress) => {
        const folderId = uuidv4();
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
                        if (typeof onProgress === 'function') {
                            onProgress((uploadedBytes / totalBytes) * 100);
                        }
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
    }, [user]);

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
            toast("error", error);
            const timer = setTimeout(() => {
                dispatch(clearError());
            }, 3000);
            return () => clearTimeout(timer);
        }
    }, [error, dispatch, toast]);

    useEffect(() => {
        if (message) {
            toast("success", message);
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
            fetchRecentFolders
        }}>
            {children}
        </FolderUploadContext.Provider>
    );
};
