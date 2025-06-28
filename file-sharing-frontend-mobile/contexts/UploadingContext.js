import { createContext, useContext, useEffect, useRef, useState } from "react";
import { useAuth } from "./AuthContext";
import { BASE_URL, CHUNK_SIZE, MAX_RETRIES } from "../config";
import { useToast } from "./ToastContext";
import * as FileSystem from "expo-file-system";

const UploadingContext = createContext();

export const UploadingProvider = ({ children }) => {
    const { toast } = useToast();
    const { user } = useAuth();

    const [uploadProgress, setUploadProgress] = useState(0);
    const [uploading, setUploading] = useState(false);
    const [cancelledFileIds, setCancelledFileIds] = useState([]);
    const cancelledRef = useRef(cancelledFileIds);

    useEffect(() => {
        cancelledRef.current = cancelledFileIds;
    }, [cancelledFileIds]);

    const isCancelled = (fileId) => cancelledRef.current.includes(fileId);
    const createChunkFile = async (fileUri, fileId, chunkNumber, start, end) => {
        const base64 = await FileSystem.readAsStringAsync(fileUri, {
            encoding: FileSystem.EncodingType.Base64,
            position: start,
            length: end - start,
        });

        const chunkPath = `${FileSystem.cacheDirectory}chunk-${fileId}-${chunkNumber}`;
        await FileSystem.writeAsStringAsync(chunkPath, base64, { encoding: FileSystem.EncodingType.Base64 });

        return chunkPath;
    };

    // ✅ Optimized Chunk Upload (retry with loop)
    const uploadChunk = async (chunkUri, fileId, chunkNumber, totalChunks) => {
        let attempts = 0;
        while (attempts <= MAX_RETRIES) {
            try {
                await fetch(`${BASE_URL}/upload/upload-chunk`, {
                    method: "POST",
                    headers: {
                        "file-id": fileId,
                        "chunk-number": chunkNumber.toString(),
                        "total-chunks": totalChunks.toString(),
                        "x-cancel": isCancelled(fileId).toString(),
                    },
                    body: new FormData().append("chunk", {
                        uri: chunkUri,
                        type: "application/octet-stream",
                        name: `chunk-${chunkNumber}`,
                    }),
                });
                return; // ✅ Success
            } catch (err) {
                attempts++;
                if (attempts > MAX_RETRIES) {
                    toast("error", "Upload Failed", `Chunk ${chunkNumber}: ${err.message}`);
                    throw err;
                } else {
                    toast("warning", "Retrying", `Chunk ${chunkNumber}, attempt ${attempts}`);
                }
            }
        }
    };


    const readAndWriteChunk = async (fileUri, fileId, chunkNumber, start, end) => {
        const length = end - start;
        const base64 = await FileSystem.readAsStringAsync(fileUri, {
            encoding: FileSystem.EncodingType.Base64,
            position: start,
            length,
        });

        const chunkUri = `${FileSystem.cacheDirectory}chunk-${fileId}-${chunkNumber}`;
        await FileSystem.writeAsStringAsync(chunkUri, base64, {
            encoding: FileSystem.EncodingType.Base64,
        });

        return chunkUri;
    };

    const uploadMultipleFilesChunked = async (files, shareDetails = {}, onProgress = () => {}) => {
        setUploading(true);

        for (const [i, file] of files.entries()) {
            if (isCancelled(file.id)) {
                toast("info", "Cancelled", `${file.name} was skipped`);
                continue;
            }

            try {
                const info = await FileSystem.getInfoAsync(file.uri);
                if (!info.exists) throw new Error(`File missing: ${file.name}`);

                const totalChunks = Math.ceil(info.size / CHUNK_SIZE);
                for (let chunkNumber = 0; chunkNumber < totalChunks; chunkNumber++) {
                    if (isCancelled(file.id)) {
                        toast("info", "Upload Cancelled", `${file.name} stopped`);
                        break;
                    }

                    const start = chunkNumber * CHUNK_SIZE;
                    const end = Math.min(start + CHUNK_SIZE, info.size);
                    const chunkUri = await createChunkFile(file.uri, file.id, chunkNumber, start, end);

                    await uploadChunk(chunkUri, file.id, chunkNumber, totalChunks);
                    onProgress(i, chunkNumber, totalChunks, Math.round(((chunkNumber + 1) / totalChunks) * 100), cancelledRef.current);

                    // Cleanup temporary chunk file
                    await FileSystem.deleteAsync(chunkUri, { idempotent: true });
                }

                if (!isCancelled(file.id)) {
                    const res = await fetch(`${BASE_URL}/upload/merge`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            fileId: file.id,
                            filename: file.name,
                            size: info.size,
                            userId: user?._id || "",
                            canceled: false,
                            ...shareDetails,
                        }),
                    });

                    if (!res.ok) {
                        const { message } = await res.json();
                        throw new Error(message || `Failed to merge ${file.name}`);
                    }

                    const { downloadUrl } = await res.json();
                    console.log(`✅ Uploaded: ${file.name}, URL: ${downloadUrl}`);
                }
            } catch (err) {
                toast("error", "Upload Error", err.message);
                console.error("Upload failed:", err);
            }
        }

        setUploading(false);
    };


    const cancelFileUpload = async (file) => {
        try {
            await fetch(`${BASE_URL}/upload/cancel`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ fileId: file.id }),
            });

            setCancelledFileIds(prev => [...prev, file.id]);

            const totalChunks = Math.ceil(file.size / CHUNK_SIZE);
            await Promise.all(Array.from({ length: totalChunks }, (_, i) => 
                FileSystem.deleteAsync(`${FileSystem.cacheDirectory}chunk-${file.id}-${i}`, { idempotent: true })
            ));

            toast("info", "Upload Cancelled", file.name);
        } catch (err) {
            toast("error", "Cancel Error", err.message);
        }
    };


    const deleteChunks = async (fileId, totalChunks) => {
        for (let i = 0; i < totalChunks; i++) {
            const chunkUri = `${FileSystem.cacheDirectory}chunk-${fileId}-${i}`;
            try {
                await FileSystem.deleteAsync(chunkUri, { idempotent: true });
            } catch (e) {
                console.warn(`Failed to delete chunk ${i}:`, e.message);
                toast("warning", "Chunk Delete Error", e.message);
            }
        }
    };

    const resetAllCanceledFiles = () => {
        setCancelledFileIds([]);
        cancelledRef.current = [];
        setUploadProgress(0);
        setUploading(false);
    };


    useEffect(() => {
        return () => {
            cancelledRef.current = [];
        };
    }, []);

    return (
        <UploadingContext.Provider
            value={{
                uploadChunk,
                uploadMultipleFilesChunked,
                cancelFileUpload,
                resetAllCanceledFiles,
                uploadProgress,
                uploading,
            }}
        >
            {children}
        </UploadingContext.Provider>
    );
};

export const useUploading = () => useContext(UploadingContext);
