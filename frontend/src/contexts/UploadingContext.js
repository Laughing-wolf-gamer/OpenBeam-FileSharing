import { createContext, useContext, useState } from "react";
import { useToast } from "./ToastingContext";
import { useAuth } from "./AuthContext";
import { encryptAESKeyWithRSA, mergeFilesIntoOne, mergeFilesIntoOneStreamed, streamZipLargeFiles } from "../utils/fileUtils";
import { BASE_URL, CHUNK_SIZE, MAX_RETRIES } from "../config";



const UploadingContext = createContext();


export const UploadingProvider = ({children})=>{
	const{createCheckToast} = useToast();
	const{user} = useAuth();

	const [uploadProgress, setUploadProgress] = useState(0);
	const[mergeProgress,setMergeProgress] = useState(0)
	const [uploading, setUploading] = useState(false);

	const uploadChunks = async(chunk, fileId, chunkNumber, totalChunks, retries = 0)=>{
		const formData = new FormData();
		formData.append("chunk", chunk);
		try {
			await fetch(`${BASE_URL}/upload/upload-chunk`, {
				method: 'POST',
				headers: {
					"file-id": fileId,
					"chunk-number": chunkNumber,
					"total-chunks": totalChunks
				},
				body: formData,
			});

		} catch (err) {
			if (retries < MAX_RETRIES) {
				console.log(`Retrying chunk ${chunkNumber}, attempt ${retries + 1}`);
				await uploadChunks(chunk, fileId, chunkNumber, totalChunks, retries + 1);
			} else {
				// throw err;
				createCheckToast('error',err?.response?.data?.message || err.message)
			}
		}
	}
	async function uploadFile(shareDetails) {
		setUploading(true);
		const{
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
		} = shareDetails
        console.log("Share Details: ",shareDetails);
		/* let encryptedKeyBase64 = '';
		let ivBase64 = '';
		if (encrypted && user) {
			const aesKey = window.crypto.getRandomValues(new Uint8Array(32));
			const iv = window.crypto.getRandomValues(new Uint8Array(16));

			// Convert to base64
			ivBase64 = btoa(String.fromCharCode(...iv));

			const encryptedKey = await encryptAESKeyWithRSA(user?.publicKey, aesKey);
			encryptedKeyBase64 = btoa(String.fromCharCode(...new Uint8Array(encryptedKey)));
		} */
		const totalChunks = Math.ceil(file.size / CHUNK_SIZE);

		try {
			for (let chunkNumber = 0; chunkNumber < totalChunks; chunkNumber++) {
				const start = chunkNumber * CHUNK_SIZE;
				const end = Math.min(start + CHUNK_SIZE, file.size);
				const chunk = file.slice(start, end);

				await uploadChunks(chunk, id, chunkNumber, totalChunks);

				// Update overall progress
				setUploadProgress(Math.round(((chunkNumber + 1) / totalChunks) * 100));
			}
			console.log('All chunks uploaded',user);
			const response = await fetch(`${BASE_URL}/upload/merge`, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
				},
				body: JSON.stringify({
					fileId: id,
					size: file.size,
					filename: file.name,
                    fileType:file.type || 'application/octet-stream',
					note,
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
			// alert(`Upload complete! Download URL: ${data.fileUrl}`);
			return data.fileUrl;

		} catch (error) {
			// alert("Upload failed: " + error.message);
			createCheckToast('error',error?.response?.data?.message || error.message)
			return '';
		} finally {
			setUploading(false);
			setUploadProgress(0);
		}
	}
	
	/* async function uploadMultipleFiles(files, filesMeta) {
		const uploadedFiles = [];
		setUploading(true);

		try {
			for (let i = 0; i < files.length; i++) {
				const file = files[i];

				const totalChunks = Math.ceil(file.size / CHUNK_SIZE);

				for (let chunkNumber = 0; chunkNumber < totalChunks; chunkNumber++) {
					const start = chunkNumber * CHUNK_SIZE;
					const end = Math.min(start + CHUNK_SIZE, file.size);
					const chunk = file.slice(start, end);

					await uploadChunks(chunk, filesMeta.id, chunkNumber, totalChunks);
					setUploadProgress(Math.round(((chunkNumber + 1) / totalChunks) * 100));
				}

				// After all chunks of this file uploaded, request merge for that file
				const response = await fetch(`${BASE_URL}/upload/merge`, {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({
						fileId: filesMeta.id,
						size: file.size,
						filename: file.name,
						note: filesMeta.note,
						userId: user?._id ?? '',
						sendingEmail: filesMeta.sendingEmail,
						createdAt: filesMeta.createdAt,
						expiresAt: filesMeta.expiresAt,
						downloadCount: filesMeta.downloadCount,
						encrypted: filesMeta.encrypted,
						password: filesMeta.password,
					}),
				});

				if (!response.ok) {
					const errorData = await response.json();
					throw new Error(errorData.message || `Failed to merge chunks for file ${file.name}`);
				}

				const data = await response.json();
				uploadedFiles.push({fileName:file.name,fileUrl:data.fileUrl})
				console.log(`Upload complete! Download URL for ${file.name}: ${data.fileUrl}`);
			}
			return uploadedFiles;
		} catch (error) {
			createCheckToast('error', error?.response?.data?.message || error.message);
		} finally {
			setUploading(false);
			setUploadProgress(0);
		}
	} */

	const handleMerge = async (selectedFiles) => {
		const mergedFile = await streamZipLargeFiles(selectedFiles, (progress) => {
			setMergeProgress(progress); // update your UI here
		});
		console.log("Ziped Files: ",mergedFile);
		return mergedFile
	};
	return(
		<UploadingContext.Provider value={{uploadFile,uploadChunks,handleMerge,uploadProgress,mergeProgress,uploading}}>
			{children}
		</UploadingContext.Provider>
	)
}


export const useUploading = () => useContext(UploadingContext);