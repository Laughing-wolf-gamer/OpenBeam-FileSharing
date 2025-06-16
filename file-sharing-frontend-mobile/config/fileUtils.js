import { zip } from 'react-native-zip-archive';
import * as FileSystem from 'expo-file-system';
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

