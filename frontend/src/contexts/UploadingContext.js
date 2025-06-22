import { createContext, useContext, useState } from "react";
import { useToast } from "./ToastingContext";
import { useAuth } from "./AuthContext";
import { streamZipLargeFiles } from "../utils/fileUtils";
import { BASE_URL, CHUNK_SIZE, MAX_RETRIES } from "../config";

const UploadingContext = createContext();

export const UploadingProvider = ({ children }) => {
    const { createCheckToast } = useToast();
    const { user } = useAuth();
    const[error,setError] = useState(null);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [mergeProgress, setMergeProgress] = useState(0);
    const [uploading, setUploading] = useState(false);
    const generateKey = async () => {
        return crypto.subtle.generateKey(
            { name: "AES-GCM", length: 256 },
            true,
            ["encrypt", "decrypt"]
        );
    };
    const encryptFile = async (file, key) => {
        const iv = crypto.getRandomValues(new Uint8Array(12)); // AES-GCM IV (nonce)
        const fileArrayBuffer = await file.arrayBuffer();

        const encryptedContent = await crypto.subtle.encrypt(
            { name: "AES-GCM", iv },
            key,
            fileArrayBuffer
        );

        return {
            encrypted: new Blob([iv, new Uint8Array(encryptedContent)]),
            iv: Array.from(iv), // store this with metadata if needed
        };
    };
    // === Helper function: upload a single chunk ===
    const uploadChunkWithRetry = async (chunk, fileId, chunkNumber, totalChunks, retries = 0) => {
        
        const formData = new FormData();
        formData.append("chunk", chunk);

        try {
            await fetch(`${BASE_URL}/upload/upload-chunk`, {
                method: 'POST',
                headers: {
                    "file-id": fileId,
                    "chunk-number": chunkNumber,
                    "total-chunks": totalChunks,
                },
                body: formData,
            });
        } catch (err) {
            if (retries < MAX_RETRIES) {
                console.warn(`Retrying chunk ${chunkNumber}, attempt ${retries + 1}`);
                return uploadChunkWithRetry(chunk, fileId, chunkNumber, totalChunks, retries + 1);
            } else {
                createCheckToast('error', err?.response?.data?.message || err.message);
                setError(err.response?.data?.message || err.message);
                throw err;
            }
        }
    };

    // === Upload a file in chunks ===
    const uploadFile = async (shareDetails) => {
        
        setUploading(true);
        const {
            id,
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
        } = shareDetails;
        const aesKey = await generateKey(); // AES-GCM key
        const { encrypted:e2e, iv } = await encryptFile(file, aesKey);
        const rawKey = await crypto.subtle.exportKey("raw", aesKey);

        // Convert ArrayBuffer → base64
        const base64Key = btoa(String.fromCharCode(...new Uint8Array(rawKey)));
        const base64IV = btoa(String.fromCharCode(...iv)); // `iv` is already a Uint8Arr
        const linkWithKey = `#key=${encodeURIComponent(base64Key)}&iv=${encodeURIComponent(base64IV)}`;
        try {
            const totalChunks = Math.ceil(file.size / CHUNK_SIZE);
            for (let chunkNumber = 0; chunkNumber < totalChunks; chunkNumber++) {
                const start = chunkNumber * CHUNK_SIZE;
                const end = Math.min(file.size, start + CHUNK_SIZE);
                
                const chunk = file.slice(start, end);

                await uploadChunkWithRetry(chunk, id, chunkNumber, totalChunks);
                setUploadProgress(Math.round(((chunkNumber + 1) / totalChunks) * 100));
            }
            /* const totalChunks = Math.ceil(e2e.size / CHUNK_SIZE);

            for (let chunkNumber = 0; chunkNumber < totalChunks; chunkNumber++) {
                const start = chunkNumber * CHUNK_SIZE;
                const end = Math.min(e2e.size, start + CHUNK_SIZE);
                const chunk = e2e.slice(start, end);
                
                await uploadChunkWithRetry(chunk, id, chunkNumber, totalChunks);
                setUploadProgress(Math.round(((chunkNumber + 1) / totalChunks) * 100));
            } */

            const response = await fetch(`${BASE_URL}/upload/merge`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    fileId: id,
                    size: file.size,
                    filename: file.name,
                    fileType: file.type || 'application/octet-stream',
                    note,
                    userId: user?._id ?? '',
                    sendingEmail:sendingEmail || [],
                    createdAt,
                    expiresAt,
                    downloadCount,
                    encrypted,
                    password,
                    isLocked,
                    unlockTime,
                    // linkWithKey,
                }),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'Failed to merge chunks');
            }

            const { fileUrl,downloadUrl } = await response.json();
            console.log("File merged successfully: ",fileUrl);            
            console.log(`Upload complete! Share URL: ${downloadUrl}`);
            return {fileUrl};

        } catch (error) {
            createCheckToast('error', error?.message || 'Upload failed');
            setError(error.response?.data?.message || error.message);
            return null;
        } finally {
            setUploading(false);
            setUploadProgress(0);
        }
    };

    // === Merge multiple files into one zip ===
    const handleMerge = async (selectedFiles) => {
        try {
            const mergedFile = await streamZipLargeFiles(selectedFiles, (progress) => {
                setMergeProgress(progress);
            });
            return mergedFile;
        } catch (error) {
            createCheckToast('error', error?.message || 'Failed to merge files');
            return null;
        }
    };

    return (
        <UploadingContext.Provider value={{
            uploadFile,
            uploadChunks: uploadChunkWithRetry,
            handleMerge,
            uploadProgress,
            mergeProgress,
            uploading,
            error
        }}>
        {children}
        </UploadingContext.Provider>
    );
};

export const useUploading = () => useContext(UploadingContext);
