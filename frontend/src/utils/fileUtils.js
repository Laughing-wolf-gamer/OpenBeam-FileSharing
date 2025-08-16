import CryptoJS from 'crypto-js';
import * as pdfjsLib from 'pdfjs-dist';
import JSZip, { file } from 'jszip';
import { Zip, ZipPassThrough } from 'fflate';
import { ZipWriter, BlobWriter, BlobReader } from '@zip.js/zip.js';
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
// ====== Thumbnail Generation ======
// Configure pdf.js worker (avoid repeated setup)
try {
	if (pdfjsLib?.GlobalWorkerOptions && !pdfjsLib.GlobalWorkerOptions.workerSrc) {
		// Use CDN worker as fallback; bundlers can alias this if needed
		pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;
	}
} catch (e) { /* ignore worker setup errors */ }

export const generateThumbnail = async (file) => {
	try {
		if (!file || !file.type) return undefined;
		if (file.type.startsWith('image/')) {
			// Return object URL (caller should revoke when done displaying list item, if needed)
			return URL.createObjectURL(file);
		}
		if (file.type === 'application/pdf') {
			return await generatePdfThumbnail(file);
		}
		if (file.type.startsWith('video/')) {
			return await generateVideoThumbnail(file);
		}
		return undefined;
	} catch (err) {
		// Silent fallback; caller can decide to log
		return undefined;
	}
};

// Thumbnail provider registry (ordered). Allows extension for new mime types.
const _thumbnailProviders = [];

// Default providers registration (only once)
let _providersInitialized = false;
function _ensureProviders() {
	if (_providersInitialized) return;
	_providersInitialized = true;
	// Image provider
	registerThumbnailProvider(
		f => !!f.type && f.type.startsWith('image/'),
		async (f) => URL.createObjectURL(f)
	);
	// PDF provider
	registerThumbnailProvider(
		f => f.type === 'application/pdf',
		async (f) => await generatePdfThumbnail(f)
	);
	// Video provider
	registerThumbnailProvider(
		f => !!f.type && f.type.startsWith('video/'),
		async (f) => await generateVideoThumbnail(f)
	);
}

export function registerThumbnailProvider(testFn, generatorFn) {
	_thumbnailProviders.push({ test: testFn, generate: generatorFn });
}

export function getThumbnailGenerator(file) {
	_ensureProviders();
	return _thumbnailProviders.find(p => {
		try { return p.test(file); } catch { return false; }
	})?.generate;
}

// Simple in-memory cache keyed by name+size+lastModified+type. Not persisted.
const _thumbnailCache = new Map();
export async function getOrCreateThumbnail(file) {
	if (!file || !file.name || typeof file.size !== 'number') return undefined;
	const key = `${file.name}:${file.size}:${file.lastModified || 0}:${file.type}`;
	if (_thumbnailCache.has(key)) return _thumbnailCache.get(key);
	const gen = getThumbnailGenerator(file);
	if (!gen) return undefined;
	try {
		const thumb = await gen(file);
		if (thumb) _thumbnailCache.set(key, thumb);
		return thumb;
	} catch {
		return undefined;
	}
}
export const generatePdfThumbnail = async (file) => {
	try {
		const objectUrl = URL.createObjectURL(file);
		const pdf = await pdfjsLib.getDocument(objectUrl).promise;
		const page = await pdf.getPage(1);
		// Target a max width to keep memory reasonable
		const desiredWidth = 240;
		const unscaledViewport = page.getViewport({ scale: 1 });
		const scale = desiredWidth / unscaledViewport.width;
		const viewport = page.getViewport({ scale });
		const canvas = document.createElement('canvas');
		const context = canvas.getContext('2d');
		canvas.width = viewport.width;
		canvas.height = viewport.height;
		await page.render({ canvasContext: context, viewport }).promise;
		const dataUrl = canvas.toDataURL('image/png');
		URL.revokeObjectURL(objectUrl);
		return dataUrl;
	} catch (err) {
		return undefined;
	}
};
export const generateVideoThumbnail = async (file) => {
	return new Promise((resolve, reject) => {
		const video = document.createElement('video');
		video.preload = 'metadata';
		video.muted = true;
		video.crossOrigin = 'anonymous';
		video.playsInline = true;
		const objectUrl = URL.createObjectURL(file);
		let timeoutId;

		const cleanup = () => {
			if (timeoutId) clearTimeout(timeoutId);
			URL.revokeObjectURL(objectUrl);
			video.remove();
		};

		const capture = () => {
			try {
				const canvas = document.createElement('canvas');
				canvas.width = 160;
				canvas.height = 90;
				const ctx = canvas.getContext('2d');
				ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
				canvas.toBlob(blob => {
					if (!blob) { reject(new Error('Thumbnail generation failed')); cleanup(); return; }
					resolve(URL.createObjectURL(blob));
					cleanup();
				}, 'image/jpeg', 0.7);
			} catch (e) { reject(e); cleanup(); }
		};

		video.addEventListener('loadeddata', () => {
			try {
				const targetTime = Math.min(1, (video.duration || 0) / 2);
				const onSeeked = () => {
					capture();
				};
				video.addEventListener('seeked', onSeeked, { once: true });
				// If seek won't move (very short video), fallback directly
				if (targetTime === 0) {
					capture();
				} else {
					video.currentTime = targetTime;
				}
			} catch (e) { reject(e); cleanup(); }
		}, { once: true });

		video.addEventListener('error', () => { reject(new Error('Video failed to load')); cleanup(); }, { once: true });
		timeoutId = setTimeout(() => { reject(new Error('Video thumbnail timeout')); cleanup(); }, 8000);
		video.src = objectUrl;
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

export const encryptFile = (fileData, password) => {
  return CryptoJS.AES.encrypt(fileData, password).toString();
};

export const decryptFile = (encryptedData, password) => {
	try {
		const bytes = CryptoJS.AES.decrypt(encryptedData, password);
		return bytes.toString(CryptoJS.enc.Utf8);
	} catch (error) {
		throw new Error('Invalid password or corrupted data');
	}
};
export async function mergeFilesIntoOne(files, onProgress) {
	const zip = new JSZip();

	for (const file of files) {
		// Add file to zip with original name
		zip.file(file.name, file);
	}

	// Generate ZIP archive with progress callback
	const zipBlob = await zip.generateAsync(
		{ type: 'blob' },
		(meta) => {
			// meta.percent gives you progress (0 - 100)
			if (onProgress) {
				onProgress(Math.round(meta.percent));
			}
		}
	);

	const timestamp = Date.now();
	const zippedFile = new File(
		[zipBlob],
		`beam-drop-${timestamp}.zip`,
		{ type: 'application/zip' }
	);

	return zippedFile;
}
export async function mergeFilesIntoOneStreamed(files, onProgress) {
	if (!files || files.length === 0) {
		throw new Error("No files provided");
	}

	return new Promise((resolve, reject) => {
		const zip = new Zip();
		const chunks = [];
		let processed = 0;

		zip.ondata = (err, data, final) => {
		if (err) {
			reject(err);
		} else {
			chunks.push(data);
			if (final) {
			const zipBlob = new Blob(chunks, { type: 'application/zip' });
			const timestamp = Date.now();
			const finalFile = new File(
				[zipBlob],
				`beam-drop-${timestamp}.zip`,
				{ type: 'application/zip' }
			);
			resolve(finalFile);
			}
		}
		};

		(async () => {
		for (const file of files) {
			if (!file || !file.name || typeof file.stream !== 'function') {
				reject(new Error("Invalid file detected"));
				return;
			}

			const passthrough = new ZipPassThrough(file.name);
			zip.add(passthrough);

			const reader = file.stream().getReader();

			try {
				while (true) {
					const { done, value } = await reader.read();
					if (done) break;
					if (value) passthrough.push(value);
				}
				passthrough.push(null);
			} catch (err) {
				reject(err);
			}

			processed++;
			if (onProgress) {
			//   onProgress(Math.round((processed / files.length) * 100));
			}
		}

		zip.end();
		})();
	});
}
export async function streamZipLargeFiles(files, onProgress) {
	const zipWriter = new ZipWriter(new BlobWriter('application/zip'));

	// Total size of all files
	const totalSize = files.reduce((sum, file) => sum + file.size, 0);
	let totalWritten = 0;

	for (let i = 0; i < files.length; i++) {
		const file = files[i];

		await zipWriter.add(file.name, new BlobReader(file), {
			onprogress: (index, total) => {
				const fileProgress = Math.round((index / total) * 100);

				// Estimate how much of this file has been written so far
				const currentWritten = index;

				// Total written bytes so far
				const estimatedTotalWritten = totalWritten + currentWritten;

				// Calculate overall progress across all files
				const totalProgress = Math.round((estimatedTotalWritten / totalSize) * 100);

				if (onProgress) {
					onProgress(totalProgress, file.name, fileProgress); 
					// You can display total % and current file's progress
				}
			}
		});

		// Once file is done, add its full size to total written
		totalWritten += file.size;
	}

	const zipBlob = await zipWriter.close();
	const zipFile = new File([zipBlob], `beam-${Date.now()}.zip`, {
		type: 'application/zip'
	});

	return zipFile;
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


// Live share chunk size (bytes). Configurable via environment variable.
// For Create React App, use REACT_APP_LIVE_SHARE_CHUNK_SIZE
// Example: REACT_APP_LIVE_SHARE_CHUNK_SIZE=131072 (128KB)
const _envChunk = Number(process.env.REACT_APP_LIVE_SHARE_CHUNK_SIZE);
export const LIVE_SHARE_CHUNK_SIZE = Number.isFinite(_envChunk) && _envChunk > 0 ? _envChunk : 64 * 1024;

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

