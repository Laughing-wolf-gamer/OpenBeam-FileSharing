import { createContext, useContext, useEffect, useRef, useState } from "react";
import { useAuth } from "./AuthContext";
import { BASE_URL, CHUNK_SIZE, MAX_RETRIES } from "../config";
import { useToast } from "./ToastContext";
import * as FileSystem from 'expo-file-system';
const UploadingContext = createContext();


export const UploadingProvider = ({children})=>{
    const{toast} = useToast();
    const{user} = useAuth();

    const [uploadProgress, setUploadProgress] = useState(0);
    const[mergeProgress,setMergeProgress] = useState(0)
    const [uploading, setUploading] = useState(false);
    const[cancelledFileIds, setCancelledFileIds] = useState([]);
    const cancelledFileIdsRef = useRef([]);
    useEffect(() => {
        cancelledFileIdsRef.current = cancelledFileIds;
    }, [cancelledFileIds]);
    
    const uploadChunks = async (chunkUri, fileId, chunkNumber, totalChunks, retries = 0) => {
        const formData = new FormData();

        formData.append('chunk', {
            uri: chunkUri,
            type: 'application/octet-stream', // generic binary
            name: `chunk-${chunkNumber}`
        });

        try {
            await fetch(`${BASE_URL}/upload/upload-chunk`, {
                method: 'POST',
                headers: {
                    'file-id': fileId,
                    'chunk-number': chunkNumber.toString(),
                    'total-chunks': totalChunks.toString()
                },
                body: formData
            });
        } catch (err) {
            if (retries < MAX_RETRIES) {
                console.log(`Retrying chunk ${chunkNumber}, attempt ${retries + 1}`);
                await uploadChunks(chunkUri, fileId, chunkNumber, totalChunks, retries + 1);
            } else {
                toast('error', err?.response?.data?.message || err.message);
            }
        }
    };
    async function uploadFile(shareDetails) {
        setUploading(true);

        const {
            id, file, note, sendingEmail, createdAt, expiresAt,
            downloadCount, encrypted, password, isLocked, unlockTime
        } = shareDetails;

        console.log("Share Details: ", shareDetails);

        const fileUri = file.uri;
        const fileInfo = await FileSystem.getInfoAsync(fileUri);
        const fileSize = fileInfo.size;

        const totalChunks = Math.ceil(fileSize / CHUNK_SIZE);

        try {
            for (let chunkNumber = 0; chunkNumber < totalChunks; chunkNumber++) {
                const start = chunkNumber * CHUNK_SIZE;
                const end = Math.min(start + CHUNK_SIZE, fileSize);
                const length = end - start;

                // Create a chunk file path
                const chunkUri = `${FileSystem.cacheDirectory}chunk-${chunkNumber}`;

                // Read and write chunk
                const fileChunk = await FileSystem.readAsStringAsync(fileUri, {
                    encoding: FileSystem.EncodingType.Base64,
                    position: start,
                    length: length
                });

                // Save chunk to temp file as binary
                await FileSystem.writeAsStringAsync(chunkUri, fileChunk, {
                    encoding: FileSystem.EncodingType.Base64
                });
                // Upload chunk
                await uploadChunks(chunkUri, id, chunkNumber, totalChunks);

                // Progress update
                setUploadProgress(Math.round(((chunkNumber + 1) / totalChunks) * 100));
            }

            console.log('All chunks uploaded');

            const response = await fetch(`${BASE_URL}/upload/merge`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    fileId: id,
                    size: fileSize,
                    filename: file.name,
                    note:note || '',
                    userId: user?._id ?? '',
                    sendingEmail,
                    createdAt,
                    expiresAt,
                    downloadCount,
                    encrypted,
                    password,
                    isLocked,
                    unlockTime,
                }),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'Failed to merge chunks');
            }

            const data = await response.json();
            return data.fileUrl;

        } catch (error) {
            toast('error', error?.response?.data?.message || error.message);
            return '';
        } finally {
            setUploading(false);
            setUploadProgress(0);
        }
    }
    const uploadMultipleFilesChunk = async (chunkUri, fileId, chunkNumber, totalChunks, retries = 0) => {
        const formData = new FormData();
        
        formData.append('chunk', {
            uri: chunkUri,
            type: 'application/octet-stream', // generic binary
            name: `chunk-${chunkNumber}`,
        });

        try {
            await fetch(`${BASE_URL}/upload/upload-chunk`, {
                method: 'POST',
                headers: {
                    'file-id': fileId,
                    'chunk-number': chunkNumber.toString(),
                    'total-chunks': totalChunks.toString(),
                    'x-cancel':cancelledFileIdsRef.current.includes(fileId).toString(),

                },
                body: formData,
            });
        } catch (err) {
            if (retries < MAX_RETRIES) {
                console.log(`Retrying chunk ${chunkNumber} (file ${fileId}), attempt ${retries + 1}`);
                await uploadMultipleFilesChunk(chunkUri, fileId, chunkNumber, totalChunks, retries + 1);
            } else {
                console.log(`Error uploading chunk for file: ${file.name} - ${err.message}`);
            }
        }
    };


    async function uploadMultipleFilesChunked(files, shareDetails = {}, onProgress = () => {}) {
        try {            
            for (let i = 0; i < files.length; i++) {
                const file = files[i];
                // ✅ Check if this file has been canceled
                if (cancelledFileIds.includes(file.id)) {
                    console.log(`Upload canceled for file: ${file.name}`);
                    continue;
                }
    
                const fileUri = file.uri;
                const fileInfo = await FileSystem.getInfoAsync(fileUri);
                if (!fileInfo.exists) throw new Error(`File does not exist: ${fileUri}`);
    
                const fileSize = fileInfo.size;
                const totalChunks = Math.ceil(fileSize / CHUNK_SIZE);
    
                for (let chunkNumber = 0; chunkNumber < totalChunks; chunkNumber++) {
                    // ✅ Stop mid-upload if file gets canceled
                     if (cancelledFileIdsRef.current.includes(file.id)) {
                        console.log(`Upload canceled mid-way for file: ${file.name}`);
                        break;
                    }
    
                    const start = chunkNumber * CHUNK_SIZE;
                    const end = Math.min(start + CHUNK_SIZE, fileSize);
                    const length = end - start;
    
                    const fileChunkBase64 = await FileSystem.readAsStringAsync(fileUri, {
                        encoding: FileSystem.EncodingType.Base64,
                        position: start,
                        length,
                    });
    
                    const chunkUri = `${FileSystem.cacheDirectory}chunk-${file.id}-${chunkNumber}`;
                    await FileSystem.writeAsStringAsync(chunkUri, fileChunkBase64, {
                        encoding: FileSystem.EncodingType.Base64,
                    });
    
                    await uploadMultipleFilesChunk(chunkUri, file.id, chunkNumber, totalChunks);
                    const percent = Math.round(((chunkNumber + 1) / totalChunks) * 100);
                    onProgress(i, chunkNumber, totalChunks, percent,cancelledFileIdsRef.current);
                }
    
                console.log(`Completed uploading chunks for file: ${file.name}`);
                
                // ✅ Skip merging if canceled
    
                const response = await fetch(`${BASE_URL}/upload/merge`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        fileId: file.id,
                        size: fileSize,
                        filename: file.name,
                        userId: user?._id ?? '',
                        canceled:cancelledFileIdsRef.current.includes(file.id),
                        // linkWithKey,
                        ...shareDetails,
                    }),
                });
    
                if (!response.ok) {
                    const errorData = await response.json();
                    throw new Error(errorData.message || `Failed to merge chunks for file ${file.name}`);
                }
    
                const { fileUrl,downloadUrl } = await response.json();
                console.log(`File merged successfully: ${fileUrl} download Url ${downloadUrl}`);
            }
        } catch (error) {
            console.error('Error uploading multiple files:', error);
        }
    }
    
    
    async function cancelFileUpload(file) {
        try {
            console.log("Canceling file: ", file.id);
        
            const response = await fetch(`${BASE_URL}/upload/cancel`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ fileId:file.id }),
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.message || 'Failed to cancel upload');
            }

            // Mark file as canceled
            setCancelledFileIds(prev => [...prev, file.id]);
            console.log(`Upload canceled and chunks removed for file ${file.id}`);
            const totalChunks = Math.ceil(file.size / CHUNK_SIZE);
            // ✅ Delete local chunks
            if (totalChunks > 0) {
                await deleteChunks(file.id, totalChunks);
            }

        } catch (err) {
            console.error('Cancel upload error:', err);
            throw err;
        }
    }
    const deleteChunks = async (fileId, totalChunks) => {
        for (let i = 0; i < totalChunks; i++) {
            const chunkUri = `${FileSystem.cacheDirectory}chunk-${fileId}-${i}`;
            try {
                await FileSystem.deleteAsync(chunkUri, { idempotent: true });
            } catch (e) {
                console.warn(`Failed to delete local chunk ${i}:`, e.message);
            }
        }
    };

    const resetAllCanceledFiles = () => {
        setCancelledFileIds([]);
        setUploadProgress(0);
        setUploading(false);
        cancelledFileIdsRef.current = [];
    }

    console.log("cancelledFileIds ",cancelledFileIdsRef.current)
    useEffect(()=>{
        return () => {
            cancelledFileIdsRef.current = []; // Clean up on unmount
        }
    },[])
    
    return(
        <UploadingContext.Provider value={{
            uploadMultipleFilesChunk,
            uploadMultipleFilesChunked,
            cancelFileUpload,
            resetAllCanceledFiles,
            uploadProgress,
            mergeProgress,
            uploading
        }}>
            {children}
        </UploadingContext.Provider>
    )
}


export const useUploading = () => useContext(UploadingContext);