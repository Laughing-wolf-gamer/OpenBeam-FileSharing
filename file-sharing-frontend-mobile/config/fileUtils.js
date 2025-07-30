import { zip } from 'react-native-zip-archive';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as MediaLibrary from 'expo-media-library';
import { Buffer } from 'buffer';
import { BASE_URL } from '.';
export const formatBytes = (bytes, decimals = 2) => {
	if (bytes === 0) return '0 Bytes';

	const k = 1024;
	const dm = decimals < 0 ? 0 : decimals;
	const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB'];

	const i = Math.floor(Math.log(bytes) / Math.log(k));

	return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
};

export const readFileAsDataURL = (file) => {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = () => resolve(reader.result);
		reader.onerror = reject;
		reader.readAsDataURL(file);
	});
};

export const getFileTypeIcon = (type) => {
	const fileType = type.split('/')[0];
	
	switch (fileType) {
		case 'image':
			return 'image';
		case 'video':
			return 'video';
		case 'audio':
			return 'music';
		case 'application':
			if (type.includes('pdf')) return 'file-text';
			if (type.includes('zip') || type.includes('compressed')) return 'archive';
			if (type.includes('spreadsheet') || type.includes('excel')) return 'table';
			if (type.includes('presentation') || type.includes('powerpoint')) return 'presentation';
			if (type.includes('document') || type.includes('word')) return 'file-text';
			return 'file';
		case 'text':
			return 'file-text';
		default:
			return 'file';
	}
};
export const generateRandomPassword = (length = 10) => {
	const charset = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()_+';
	let password = '';
	
	for (let i = 0; i < length; i++) {
		const randomIndex = Math.floor(Math.random() * charset.length);
		password += charset[randomIndex];
	}
	
	return password;
};


export async function zipFilesInReactNative(fileObjects, zipFileName, folderInZip = '') {
    const tempFolder = `${FileSystem.documentDirectory}zip-temp/`;
    const targetPath = `${FileSystem.documentDirectory}${zipFileName}.zip`;
    const subFolder = folderInZip ? `${tempFolder}${folderInZip}/` : tempFolder;

    // Clean temp
    await FileSystem.deleteAsync(tempFolder, { idempotent: true });
    await FileSystem.makeDirectoryAsync(subFolder, { intermediates: true });

    // Copy files into temp (or subfolder)
    for (const file of fileObjects) {
        const destination = `${subFolder}${file.name}`;
        await FileSystem.copyAsync({ from: file.uri, to: destination });
    }

    // Zip it
    const zipResultPath = await zip(tempFolder, targetPath);

    // Cleanup
    await FileSystem.deleteAsync(tempFolder, { idempotent: true });

    return zipResultPath;
}


export async function encryptAESKeyWithRSA(publicKeyPem, aesKeyBuffer) {
	const encoder = new TextEncoder();
	const key = await window.crypto.subtle.importKey(
		'spki',
		pemToArrayBuffer(publicKeyPem),
		{
			name: 'RSA-OAEP',
			hash: 'SHA-256',
		},
		false,
		['encrypt']
	);

	return await window.crypto.subtle.encrypt(
		{ name: 'RSA-OAEP' },
		key,
		aesKeyBuffer
	);
}

export function pemToArrayBuffer(pem) {
	const b64Lines = pem.replace(/-----(BEGIN|END) PUBLIC KEY-----/g, '').trim();
	const b64 = b64Lines.replace(/\s+/g, '');
	const binary = atob(b64);
	const bytes = new Uint8Array(binary.length);
	for (let i = 0; i < binary.length; i++) {
		bytes[i] = binary.charCodeAt(i);
	}
	return bytes.buffer;
}
export const formatElapsedTime = (seconds) => {
	if (seconds < 60) return `${Math.ceil(seconds)}s`;
	if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${Math.ceil(seconds % 60)}s`;
	const hours = Math.floor(seconds / 3600);
	const mins = Math.floor((seconds % 3600) / 60);
	return `${hours}h ${mins}m`;
};
export const startDownloadInChunks = async (downloadingFile, setDownloadProgress, alerted) => {
    try {
        const { size: fileSize, filename, fileId } = downloadingFile;

        if (!fileSize || isNaN(fileSize) || !filename || !fileId) {
            alerted('error', 'Error', 'Invalid file info. Please try again.');
            return;
        }

        const CHUNK_SIZE = 1024 * 1024; // 1MB
        const totalChunks = Math.ceil(fileSize / CHUNK_SIZE);
        const fileUri = FileSystem.documentDirectory + filename;

        // Delete old file if exists
        await FileSystem.deleteAsync(fileUri, { idempotent: true });

        const downloadUri = `${BASE_URL}/upload/download-chunk`;

        const allChunks = [];

        for (let i = 0; i < totalChunks; i++) {
        const chunkUrl = `${downloadUri}/${fileId}/${i}`;
        const response = await fetch(chunkUrl);
        if (!response.ok) {
            alerted('error', 'Chunk Fetch Error', `Failed to download chunk ${i + 1}`);
            return;
        }

        const arrayBuffer = await response.arrayBuffer();
        const chunkData = Buffer.from(arrayBuffer);
        allChunks.push(chunkData);

        const progress = ((i + 1) / totalChunks) * 100;
            setDownloadProgress(progress);
        }

        const finalBuffer = Buffer.concat(allChunks);

        await FileSystem.writeAsStringAsync(
            fileUri,
            finalBuffer.toString('base64'),
            { encoding: FileSystem.EncodingType.Base64 }
        );

        const savedFile = await FileSystem.getInfoAsync(fileUri);
        console.log(`✅ File saved at: ${fileUri} (${savedFile.size} bytes)`);

        // Optional: Ask for permission to move/share
        /* const { status } = await MediaLibrary.requestPermissionsAsync();
        if (status !== 'granted') {
            alerted('warning', 'Permission Needed', 'Media library permission is required to save file.');
            return;
        }
        // Save to media (optional)
        const asset = await MediaLibrary.createAssetAsync(fileUri);
        await MediaLibrary.createAlbumAsync("BeamDrop Downloads", asset, false); */
		
        if (await Sharing.isAvailableAsync()) {
            await Sharing.shareAsync(fileUri);
        }

        alerted('success', 'Download Complete', 'File has been downloaded and saved!');
    } catch (err) {
        console.error('❌ Error:', err);
        alerted('error', 'Download Failed', err.message || 'Unexpected error.');
    }
};

