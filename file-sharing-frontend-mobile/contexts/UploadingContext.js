import { createContext, useContext, useState } from "react";
import { useAuth } from "./AuthContext";
import { BASE_URL, CHUNK_SIZE, MAX_RETRIES } from "../config";
import { useToast } from "./ToastContext";
import * as FileSystem from 'expo-file-system';
import { zipFilesInReactNative } from "../config/fileUtils";


const UploadingContext = createContext();


export const UploadingProvider = ({children})=>{
    const{toast} = useToast();
    const{user} = useAuth();

    const [uploadProgress, setUploadProgress] = useState(0);
    const[mergeProgress,setMergeProgress] = useState(0)
    const [uploading, setUploading] = useState(false);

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
                body: formData,
            });
        } catch (err) {
            if (retries < MAX_RETRIES) {
                console.log(`Retrying chunk ${chunkNumber} (file ${fileId}), attempt ${retries + 1}`);
                await uploadMultipleFilesChunk(chunkUri, fileId, chunkNumber, totalChunks, retries + 1);
            } else {
                throw err; // let the caller handle error
            }
        }
    };
    async function uploadMultipleFilesChunked(files, shareDetails = {}, onProgress = () => {}) {
        for (let i = 0; i < files.length; i++) {
            const file = files[i];
            const fileUri = file.uri;

            // Get file info (size)
            const fileInfo = await FileSystem.getInfoAsync(fileUri);
            if (!fileInfo.exists) throw new Error(`File does not exist: ${fileUri}`);

            const fileSize = fileInfo.size;
            const totalChunks = Math.ceil(fileSize / CHUNK_SIZE);

            console.log(`Uploading file ${i + 1}/${files.length}: ${file.name}, size: ${fileSize} bytes`);

            // Upload each chunk
            for (let chunkNumber = 0; chunkNumber < totalChunks; chunkNumber++) {
                const start = chunkNumber * CHUNK_SIZE;
                const end = Math.min(start + CHUNK_SIZE, fileSize);
                const length = end - start;

                // Read chunk as base64 from file
                const fileChunkBase64 = await FileSystem.readAsStringAsync(fileUri, {
                    encoding: FileSystem.EncodingType.Base64,
                    position: start,
                    length,
                });

                // Write chunk to cache for upload
                const chunkUri = `${FileSystem.cacheDirectory}chunk-${file.id}-${chunkNumber}`;
                await FileSystem.writeAsStringAsync(chunkUri, fileChunkBase64, {
                    encoding: FileSystem.EncodingType.Base64,
                });

                // Upload the chunk
                await uploadMultipleFilesChunk(chunkUri, file.id, chunkNumber, totalChunks);

                // Report progress
                const percent = Math.round(((chunkNumber + 1) / totalChunks) * 100);
                onProgress(i, chunkNumber, totalChunks, percent);
            }

            console.log(`Completed uploading all chunks for file: ${file.name}`);

            // After all chunks uploaded, notify backend to merge for this file
            const response = await fetch(`${BASE_URL}/upload/merge`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    fileId: file.id,
                    size: fileSize,
                    filename: file.name,
                    userId: user?._id ?? '',
                    ...shareDetails,
                }),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || `Failed to merge chunks for file ${file.name}`);
            }

            const data = await response.json();
            console.log(`File id = ${file.id} ${file.name} merged successfully:`, data.fileUrl);
        }
    }

    const handleMerge = async (selectedFiles) => {
        setMergeProgress(0); // Start UI at 0%

        // Optional: simulate progress (react-native-zip-archive doesn't support it natively)
        let simulatedProgress = 0;
        const progressInterval = setInterval(() => {
            simulatedProgress += 10;
            setMergeProgress(Math.min(simulatedProgress, 100));
        }, 200);

        const zipPath = await zipFilesInReactNative(selectedFiles, 'beam-archive', 'MyFiles'); // zip with folder inside

        clearInterval(progressInterval);
        setMergeProgress(100);

        console.log('Zipped Files:', zipPath);
        return zipPath;
    };

    return(
        <UploadingContext.Provider value={{
            uploadFile,
            uploadChunks,
            handleMerge,
            uploadMultipleFilesChunk,
            uploadMultipleFilesChunked,
            uploadProgress,
            mergeProgress,
            uploading
        }}>
            {children}
        </UploadingContext.Provider>
    )
}


export const useUploading = () => useContext(UploadingContext);