import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Download, Shield, Clock, File } from 'lucide-react';
import { formatBytes } from '../utils/fileUtils';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { ProgressBar } from '../components/ui/ProgressBar';
import { useDispatch, useSelector } from 'react-redux';
import { tryDecryptFile, tryDownloadFile } from '../store-slice/upload-slice';
import { useToast } from '../contexts/ToastingContext';
import { BASE_URL, CLIENT_URL } from '../config';
import logger from '../utils/logger.utils';
// import { decodeBrandConfig, applyBrandConfig } from '../utils/branding';
import LoadingSpinner from '../components/overlays/LoadingSpinner';
import { LazyLoadImage } from 'react-lazy-load-image-component';
import 'react-lazy-load-image-component/src/effects/blur.css';
import axiosInstance from '../utils/axiosInstance';
import streamSaver from "streamsaver";
import SEOManager from '../hooks/SEOManager';
const MAX_RETRIES_PER_CHUNK = 3;
const RETRY_BASE_DELAY_MS = 500;
const CHUNK_SIZE_DEFAULT = 1024 * 1024; // 1MB default
// Branding utilities: encode/decode brand config and apply CSS variables dynamically
// Brand config structure:
// {
//   primaryColor: string,
//   backgroundStart: string,
//   backgroundEnd: string,
//   textColor: string,
//   logoDataUrl?: string, // optional data URL for logo
//   backgroundImage?: string // optional data URL or URL
// }

// Encode brand config into a compact, URL-safe token.
// Strategy:
// 1. Omit values that match defaults.
// 2. Use short keys (p,s,e,t,l,i) for (primary,start,end,text,logo,image).
// 3. Strip leading '#' from colors (re-added on decode).
// 4. Base64URL (no padding) of the minimized JSON.
// Backward compatibility: decode also supports legacy (encodeURIComponent+base64) format.
function encodeBrandConfig(cfg){
	try {
		const out = {};
		if(cfg.primaryColor && cfg.primaryColor !== DEFAULT_BRAND.primaryColor) out.p = cfg.primaryColor.replace(/^#/,'');
		if(cfg.backgroundStart && cfg.backgroundStart !== DEFAULT_BRAND.backgroundStart) out.s = cfg.backgroundStart.replace(/^#/,'');
		if(cfg.backgroundEnd && cfg.backgroundEnd !== DEFAULT_BRAND.backgroundEnd) out.e = cfg.backgroundEnd.replace(/^#/,'');
		if(cfg.textColor && cfg.textColor !== DEFAULT_BRAND.textColor) out.t = cfg.textColor.replace(/^#/,'');
		if(cfg.logoDataUrl) out.l = cfg.logoDataUrl; // Large – consider server persistence for further shortening
		if(cfg.backgroundImage) out.i = cfg.backgroundImage; // Large – same note
		const json = JSON.stringify(out);
		const b64 = btoa(json).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
		return b64;
	} catch(e){
		return '';
	}
}

function decodeBrandConfig(str){
	if(!str) return null;
	// Try new base64url first
	const tryDecodeNew = () => {
		let b64 = str.replace(/-/g,'+').replace(/_/g,'/');
		while(b64.length % 4) b64 += '='; // pad
		const json = atob(b64);
		return JSON.parse(json);
	};
	const tryDecodeLegacy = () => {
		return JSON.parse(decodeURIComponent(atob(str)));
	};
	let raw;
	try { raw = tryDecodeNew(); } catch(e){
		try { raw = tryDecodeLegacy(); } catch(e2){ return null; }
	}
	if(!raw || typeof raw !== 'object') return null;
	// Detect short-key format vs full.
	if('p' in raw || 's' in raw || 'e' in raw || 't' in raw || 'l' in raw || 'i' in raw){
		return {
			primaryColor: raw.p ? addHash(raw.p) : DEFAULT_BRAND.primaryColor,
			backgroundStart: raw.s ? addHash(raw.s) : DEFAULT_BRAND.backgroundStart,
			backgroundEnd: raw.e ? addHash(raw.e) : DEFAULT_BRAND.backgroundEnd,
			textColor: raw.t ? addHash(raw.t) : DEFAULT_BRAND.textColor,
			logoDataUrl: raw.l,
			backgroundImage: raw.i
		};
	}
	return raw; // Legacy full object
}

function addHash(v){ return v.startsWith('#') ? v : `#${v}`; }

function applyBrandConfig(cfg){
	if(!cfg) return;
	const root = document.documentElement;
	if(cfg.primaryColor) root.style.setProperty('--brand-primary', cfg.primaryColor);
	if(cfg.textColor) root.style.setProperty('--brand-text', cfg.textColor);
	if(cfg.backgroundStart && cfg.backgroundEnd){
		root.style.setProperty('--brand-bg-gradient', `linear-gradient(135deg, ${cfg.backgroundStart}, ${cfg.backgroundEnd})`);
	} else if(cfg.backgroundStart){
		root.style.setProperty('--brand-bg-gradient', cfg.backgroundStart);
	}
	if(cfg.logoUrl){
		root.style.setProperty('--brand-logo-url', `url(${cfg.logoUrl})`);
	}
	if(cfg.backgroundImage){
		root.style.setProperty('--brand-background-image', `url(${cfg.backgroundImage})`);
	}
}

const DEFAULT_BRAND = {
	primaryColor:'#6366f1',
	backgroundStart:'#0f172a',
	backgroundEnd:'#1e293b',
	textColor:'#ffffff'
};


export const DownloadPage = () => {
	const { id } = useParams();
	const {isLoading, downloadingFile,error } = useSelector(state => state.uploads);
	const navigate = useNavigate();
	const [share, setShare] = useState(null);
	const [password, setPassword] = useState('');
	const [passwordError, setPasswordError] = useState('');
	const [isUnlocked, setIsUnlocked] = useState(false);
	const [downloadProgress, setDownloadProgress] = useState(0);
	const [expirationText, setExpirationText] = useState('');
    const [unlockTime, setUnlockTime] = useState(null);
    const [unlockCountdown, setUnlockCountdown] = useState('');
	const{toast} = useToast();
	const dispatch = useDispatch();
	const [brandSettings, setBrandSettings] = useState({
        primaryColor: '',
        backgroundStart: '',
        backgroundEnd: '',
        textColor: ''
    });



	const fetchExpirationTime = async () => {
		setShare(downloadingFile);
		if (!downloadingFile) return;
		if (!downloadingFile.encrypted) {
			setIsUnlocked(true);
		}
		const now = new Date();
		const expiry = new Date(downloadingFile.expiresAt);
		const diffTime = Math.abs(expiry.getTime() - now.getTime());
		const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

		if (diffDays > 1) {
			setExpirationText(`Expires in ${diffDays} days`);
		} else {
			const diffHours = Math.ceil(diffTime / (1000 * 60 * 60));
			if (diffHours > 1) {
				setExpirationText(`Expires in ${diffHours} hours`);
			} else {
				const diffMinutes = Math.ceil(diffTime / (1000 * 60));
				setExpirationText(`Expires in ${diffMinutes} minutes`);
			}
		}
		
	}
	useEffect(()=>{
		if(downloadingFile){
			fetchExpirationTime();
		}
	},[downloadingFile])
	useEffect(() => {
        if(id){
            dispatch(tryDownloadFile(id));
        }
	}, [id]);
	// Apply branding (supports inline token or preset id)
	useEffect(()=>{
		(async ()=>{
			try {
				const params = new URLSearchParams(window.location.search);
				const brandToken = params.get('brand');
				if (brandToken && brandToken.startsWith('P')) {
    				const id = brandToken.slice(1);
					try {
						const res = await axiosInstance.get(`${BASE_URL}/branding/preset/${id}`);
						const json = await res.data;
						logger.info('Brand preset fetched:', json.preset);
						if(json?.preset){
							applyBrandConfig({
								primaryColor: json.preset.primaryColor,
								backgroundStart: json.preset.backgroundStart,
								backgroundEnd: json.preset.backgroundEnd,
								textColor: json.preset.textColor,
								logoUrl: json.preset.logoUrl,
								backgroundImage: json.preset.backgroundUrl
							});
							/* setBrandSettings({
								primaryColor: json.preset.primaryColor ,
								backgroundStart: json.preset.backgroundStart,
								backgroundEnd: json.preset.backgroundEnd,
								textColor: json.preset.textColor
							}); */
						}
					} catch(e){
						logger.error('Preset fetch failed '+e.message);
					}
				} else if (brandToken) {
					const cfg = decodeBrandConfig(brandToken);
					if(cfg) {
						applyBrandConfig(cfg);
						/* setBrandSettings({
							primaryColor: cfg.primaryColor || '#1dc98f',
							backgroundStart: cfg.backgroundStart || '#ff0505',
							backgroundEnd: cfg.backgroundEnd || '#1e293b',
							textColor: cfg.textColor || '#222222'
						}); */
					}
				} else {
					// No brand token, apply defaults only once
					applyBrandConfig({
						primaryColor: '#1dc98f',
						backgroundStart: '#ff0505',
						backgroundEnd: '#1e293b',
						textColor: '#222222'
					});
				}
			} catch (e){
				logger.error('Brand parse failed: '+ e.message);
			}
		})();
	},[]);
	useEffect(() => {
		if(downloadingFile){
			setIsUnlocked(!downloadingFile?.encrypted);
		}
	},[downloadingFile])
	useEffect(()=>{
		if(error){
			setPasswordError(error);
		}
	},[error])


    useEffect(() => {
        if (downloadingFile?.isLocked && downloadingFile?.unlockTime) {
            const unlockDate = new Date(downloadingFile.unlockTime);
            setUnlockTime(unlockDate);
            let intervalId;
            const updateCountdown = () => {
                const now = new Date();
                const diff = unlockDate.getTime() - now.getTime();

                // If unlock time is in the future, file is locked
                if (diff > 0) {
                    const hours = Math.floor(diff / (1000 * 60 * 60));
                    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
                    const seconds = Math.floor((diff % (1000 * 60)) / 1000);

                    setUnlockCountdown(`${hours}h ${minutes}m ${seconds}s`);
                    setIsUnlocked(false); // File is still locked
                } else {
                    setUnlockCountdown('Unlocked!');
                    setIsUnlocked(true); // File is now unlocked
                    clearInterval(intervalId);
                }
            };

            updateCountdown(); // Initial call
            intervalId = setInterval(updateCountdown, 1000);

            return () => clearInterval(intervalId);
        }
    }, [downloadingFile]);

    useEffect(() => {
		if (!downloadingFile?.expiresAt) return;

		const updateCountdown = () => {
			const now = new Date();
			const expiry = new Date(downloadingFile.expiresAt);
			const diffMs = expiry - now;

			if (diffMs <= 0) {
				setExpirationText("Expired");
                // dispatch(tryDownloadFile(id));
                navigate('/upload');
				return;
			}

			const totalSeconds = Math.floor(diffMs / 1000);
			const days = Math.floor(totalSeconds / (60 * 60 * 24));
			const hours = Math.floor((totalSeconds % (60 * 60 * 24)) / (60 * 60));
			const minutes = Math.floor((totalSeconds % (60 * 60)) / 60);
			const seconds = totalSeconds % 60;

			let text = "Expires in ";
			if (days > 0) text += `${days} day${days > 1 ? 's' : ''} `;
			if (hours > 0 || days > 0) text += `${hours} hour${hours !== 1 ? 's' : ''} `;
			if (minutes > 0 || hours > 0 || days > 0) text += `${minutes} minute${minutes !== 1 ? 's' : ''} `;
			text += `${seconds} second${seconds !== 1 ? 's' : ''}`;

			setExpirationText(text.trim());
		};

		updateCountdown(); // Run immediately on mount
		const interval = setInterval(updateCountdown, 1000);

		return () => clearInterval(interval);
	}, [downloadingFile?.expiresAt]);

    const decryptAES = async (encryptedData, base64Key) => {
        const keyBuffer = Uint8Array.from(atob(base64Key), c => c.charCodeAt(0));
        const cryptoKey = await crypto.subtle.importKey('raw', keyBuffer, { name: 'AES-GCM' }, false, ['decrypt']);

        // Assume first 12 bytes are the IV
        const iv = encryptedData.slice(0, 12);
        const ciphertext = encryptedData.slice(12);

        return await crypto.subtle.decrypt(
            { name: 'AES-GCM', iv: new Uint8Array(iv) },
            cryptoKey,
            ciphertext
        );
    };
    const concatenateChunks = (chunks) => {
        const totalLength = chunks.reduce((sum, chunk) => sum + chunk.byteLength, 0);
        const combined = new Uint8Array(totalLength);
        let offset = 0;
        for (const chunk of chunks) {
            combined.set(new Uint8Array(chunk), offset);
            offset += chunk.byteLength;
        }
        return combined.buffer;
    };



	const unlockFiles = async () => {
        if (!share || !share.encrypted) return;
		try {
        	await dispatch(tryDecryptFile({id,password})).unwrap()
		} catch (error) {
			logger.log("Failed to decrypt file:", error)
		}finally{
        	dispatch(tryDownloadFile(id));
		}
    };
	
	const downloadInChunk = async () => {
		if (!share) {
			toast('error', 'File is not found!');
			return;
		}
		if (!share.fileUrl) {
			toast('error', 'File URL not found!');
			return;
		}
		if (unlockTime && unlockCountdown !== 'Unlocked!') {
			toast('error', 'File is Locked!');
			return;
		}

		const fileId = downloadingFile.fileId;
		const fileName = share.filename;

		// Metadata
		let authoritativeTotalChunks = null;
		let authoritativeChunkSize = null;
		let authoritativeSize = null;
		try {
			const metaRes = await fetch(`${BASE_URL}/upload/chunk-metadata/${fileId}`);
			if (metaRes.ok) {
				const meta = await metaRes.json();
				authoritativeTotalChunks = meta.totalChunks;
				authoritativeChunkSize = meta.chunkSize;
				authoritativeSize = meta.size;
				logger.info(`Using authoritative metadata: totalChunks=${authoritativeTotalChunks} size=${authoritativeSize}`);
			} else {
				logger.warn('Metadata fetch failed status=' + metaRes.status);
			}
		} catch (e) {
			logger.warn('Metadata fetch error: ' + e.message);
		}

		let serverReportedTotalChunks = authoritativeTotalChunks;
		let CHUNK_SIZE = authoritativeChunkSize || CHUNK_SIZE_DEFAULT;
		let totalSizeFromProgress = authoritativeSize || share.size || 0;
		const expectedChunksFromMeta = (authoritativeTotalChunks)
			? authoritativeTotalChunks
			: (share.size ? Math.ceil(share.size / CHUNK_SIZE) : null);

		const sleep = (ms) => new Promise(res => setTimeout(res, ms));

		const fetchChunk = async (index) => {
			if (expectedChunksFromMeta && index >= expectedChunksFromMeta + 2) {
				logger.warn(`Prevented request for chunk ${index} beyond expected meta bound ${expectedChunksFromMeta}`);
				return { done: true };
			}
			for (let attempt = 1; attempt <= MAX_RETRIES_PER_CHUNK; attempt++) {
				try {
					const controller = new AbortController();
					const timeoutId = setTimeout(() => controller.abort(), 30000);
					const res = await fetch(`${BASE_URL}/upload/download-chunk/${fileId}/${index}`, { signal: controller.signal });
					clearTimeout(timeoutId);
					if (res.status === 416) {
						logger.info(`416 at chunk ${index} => completion`);
						return { done: true };
					}
					if (!res.ok) throw new Error(`Status ${res.status}`);

					if (serverReportedTotalChunks == null) {
						const headerTotal = res.headers.get('x-total-chunks');
						const headerChunkSize = res.headers.get('x-chunk-size');
						if (headerChunkSize) {
							const parsedSize = parseInt(headerChunkSize, 10);
							if (!Number.isNaN(parsedSize) && parsedSize > 0) CHUNK_SIZE = parsedSize;
						}
						if (headerTotal) {
							const parsed = parseInt(headerTotal, 10);
							if (!Number.isNaN(parsed)) serverReportedTotalChunks = parsed;
						}
						const contentRange = res.headers.get('content-range');
						if (contentRange) {
							const match = /bytes\s+\d+-\d+\/(\d+)/i.exec(contentRange);
							if (match) {
								const parsedTotal = parseInt(match[1], 10);
								if (!Number.isNaN(parsedTotal)) totalSizeFromProgress = parsedTotal;
							}
						}
					}

					const buf = await res.arrayBuffer();
					return { buffer: buf };
				} catch (err) {
					logger.error(`Chunk ${index} attempt ${attempt} failed: ${err.message}`);
					if (attempt === MAX_RETRIES_PER_CHUNK) throw err;
					const backoff = RETRY_BASE_DELAY_MS * Math.pow(2, attempt - 1) + Math.random() * 200;
					await sleep(backoff);
				}
			}
		};

		// Decide whether to stream or keep in memory
		const useStreaming = (share.size && share.size > 1e9); // >1GB => stream

		if (useStreaming) {
			// --- STREAMING MODE (for large files) ---
			logger.info(`Streaming download for ${fileName} (${share.size} bytes)`);

			const fileStream = streamSaver.createWriteStream(fileName);
			const writer = fileStream.getWriter();

			let receivedBytes = 0;
			let index = 0;

			try {
				while (true) {
					if (serverReportedTotalChunks != null && index >= serverReportedTotalChunks) break;

					const { buffer, done } = await fetchChunk(index) || {};
					if (done) break;
					if (!buffer) break;

					await writer.write(new Uint8Array(buffer));
					receivedBytes += buffer.byteLength;
					index++;

					const progress = totalSizeFromProgress > 0
						? Math.min(100, Math.round((receivedBytes / totalSizeFromProgress) * 100))
						: 0;
					setDownloadProgress(progress);
				}

				await writer.close();
				toast('success', 'Download complete!');
			} catch (err) {
				toast('error', `Download failed: ${err.message}`);
				logger.error(`Streaming download failed: ${err.message}`);
				await writer.abort(err);
			} finally {
				setDownloadProgress(0);
			}
		} else {
			// --- IN-MEMORY MODE (for small files) ---
			logger.info(`Buffering download for ${fileName} (small file)`);

			const chunkBuffers = [];
			let receivedBytes = 0;
			let failed = false;
			let index = 0;

			while (true) {
				if (serverReportedTotalChunks != null && index >= serverReportedTotalChunks) break;

				try {
					const { buffer, done } = await fetchChunk(index) || {};
					if (done) break;
					if (!buffer) {
						failed = true;
						toast('error', `Chunk ${index + 1} missing.`);
						break;
					}

					chunkBuffers[index] = buffer;
					receivedBytes += buffer.byteLength;
					index++;

					const progress = totalSizeFromProgress > 0
						? Math.min(100, Math.round((receivedBytes / totalSizeFromProgress) * 100))
						: 0;
					setDownloadProgress(progress);
				} catch (err) {
					failed = true;
					toast('error', `Download failed at chunk ${index + 1}.`);
					logger.error(`Failed at chunk ${index}: ${err.message}`);
					break;
				}
			}

			if (failed) return;

			try {
				const totalLength = chunkBuffers.reduce((sum, b) => sum + (b?.byteLength || 0), 0);
				const merged = new Uint8Array(totalLength);
				let offset = 0;
				for (const b of chunkBuffers) {
					if (!b) continue;
					merged.set(new Uint8Array(b), offset);
					offset += b.byteLength;
				}

				// Integrity check
				if (share.contentHash && window.crypto?.subtle) {
					try {
						const digest = await window.crypto.subtle.digest('SHA-256', merged.buffer);
						const hex = Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
						if (hex !== share.contentHash) {
							toast('error', 'Integrity check failed.');
							logger.error(`Expected ${share.contentHash} got ${hex}`);
							return;
						}
					} catch (err) {
						logger.warn('Integrity check skipped: ' + err.message);
					}
				}

				const blob = new Blob([merged.buffer], { type: 'application/octet-stream' });
				const link = document.createElement('a');
				link.href = URL.createObjectURL(blob);
				link.download = fileName;
				document.body.appendChild(link);
				link.click();
				document.body.removeChild(link);
				URL.revokeObjectURL(link.href);

				toast('success', 'Download complete!');
			} catch (err) {
				toast('error', 'Failed to assemble file');
				logger.error('Failed merging chunks: ' + err.message);
			} finally {
				setDownloadProgress(0);
			}
		}

		// Notify server that download is complete
		try {
			const resp = await fetch(`${BASE_URL}/upload/mark-complete/${fileId}`, { method: 'POST' });
			if (resp.ok) {
				const json = await resp.json();
				if (json.deleted) {
					toast('info', 'File deleted after download');
					setTimeout(() => navigate('/upload'), 1500);
				}
			}
		} catch (e) {
			logger.warn('mark-complete failed ' + e.message);
		}
	};
    
    /* const downloadInChunk = async()=>{
        if (!share) {
            toast('error', 'File is not found!');
            return;
        }
        if (!share.fileUrl) {
            toast('error', 'File URL not found!');
            return;
        }
        if (unlockTime && unlockCountdown !== 'Unlocked!') {
            toast('error', 'File is Locked!');
            return;
        }
		const fileId = downloadingFile.fileId;
		const fileName = share.filename;

		// Pre-fetch authoritative metadata (especially important under HTTPS / CDNs)
		let authoritativeTotalChunks = null;
		let authoritativeChunkSize = null;
		let authoritativeSize = null;
		try {
			const metaRes = await fetch(`${BASE_URL}/upload/chunk-metadata/${fileId}`);
			if (metaRes.ok) {
				const meta = await metaRes.json();
				authoritativeTotalChunks = meta.totalChunks;
				authoritativeChunkSize = meta.chunkSize;
				authoritativeSize = meta.size;
				logger.info(`Using authoritative metadata: totalChunks=${authoritativeTotalChunks} size=${authoritativeSize}`);
			} else {
				logger.warn('Metadata fetch failed status=' + metaRes.status);
			}
		} catch (e) {
			logger.warn('Metadata fetch error: ' + e.message);
		}
		const MAX_RETRIES_PER_CHUNK = 3;
		const RETRY_BASE_DELAY_MS = 500;
		let serverReportedTotalChunks = authoritativeTotalChunks;
		let CHUNK_SIZE = authoritativeChunkSize || 1024 * 1024; // default, may be overridden
		const expectedChunksFromMeta = (authoritativeTotalChunks) ? authoritativeTotalChunks : (share.size ? Math.ceil(share.size / CHUNK_SIZE) : null);

		const chunkBuffers = [];
		let receivedBytes = 0;
		let failed = false;
		let totalSizeFromProgress = authoritativeSize || share.size || 0; // fallback for percent; may correct later

		const sleep = (ms) => new Promise(res => setTimeout(res, ms));

		const fetchChunk = async (index) => {
			// Guard: don't ask past meta expectation if we have one
			if (expectedChunksFromMeta && index >= expectedChunksFromMeta + 2) { // +2 tolerance in case server recalculates
				logger.warn(`Prevented request for chunk ${index} beyond expected meta bound ${expectedChunksFromMeta}`);
				return { done: true };
			}
			for (let attempt = 1; attempt <= MAX_RETRIES_PER_CHUNK; attempt++) {
				try {
					const controller = new AbortController();
					const timeoutId = setTimeout(() => controller.abort(), 30000);
					const res = await fetch(`${BASE_URL}/upload/download-chunk/${fileId}/${index}`, { signal: controller.signal });
					clearTimeout(timeoutId);
					if (res.status === 416) {
						logger.info(`416 Range Not Satisfiable at chunk ${index}. Treating as completion.`);
						return { done: true };
					}
					if (!res.ok) throw new Error(`Status ${res.status}`);
					// Read headers for dynamic info
					if (serverReportedTotalChunks == null) {
						const headerTotal = res.headers.get('x-total-chunks');
						const headerChunkSize = res.headers.get('x-chunk-size');
						if (headerChunkSize) {
							const parsedSize = parseInt(headerChunkSize, 10);
							if (!Number.isNaN(parsedSize) && parsedSize > 0) CHUNK_SIZE = parsedSize;
						}
						if (headerTotal) {
							const parsed = parseInt(headerTotal, 10);
							if (!Number.isNaN(parsed)) serverReportedTotalChunks = parsed;
						}
						// Also attempt to parse total size from Content-Range
						const contentRange = res.headers.get('content-range');
						if (contentRange) {
							// format: bytes start-end/total
							const match = /bytes\s+\d+-\d+\/(\d+)/i.exec(contentRange);
							if (match) {
								const parsedTotal = parseInt(match[1], 10);
								if (!Number.isNaN(parsedTotal)) totalSizeFromProgress = parsedTotal;
							}
						}
						if (!headerTotal) {
							logger.warn('Did not receive X-Total-Chunks header on first successful chunk; relying on size metadata which may cause trailing 416.');
						}
					}
					const buf = await res.arrayBuffer();
					return { buffer: buf };
				} catch (err) {
					logger.error(`Chunk ${index} attempt ${attempt} failed: ${err.message}`);
					if (attempt === MAX_RETRIES_PER_CHUNK) throw err;
					const backoff = RETRY_BASE_DELAY_MS * Math.pow(2, attempt - 1) + Math.random() * 200;
					await sleep(backoff);
				}
			}
		};

		let index = 0;
		while (true) {
			if (serverReportedTotalChunks != null && index >= serverReportedTotalChunks) {
				logger.info(`Stopping at index ${index}; reached server reported total ${serverReportedTotalChunks}`);
				break; // done
			}
			try {
				const { buffer, done } = await fetchChunk(index) || {};
				if (done) break;
				if (!buffer) {
					failed = true;
					toast('error', `Chunk ${index + 1} missing.`);
					break;
				}
				chunkBuffers[index] = buffer;
				receivedBytes += buffer.byteLength;
				index++;
				const progress = totalSizeFromProgress > 0 ? Math.min(100, Math.round((receivedBytes / totalSizeFromProgress) * 100)) : 0;
				setDownloadProgress(progress);
			} catch (err) {
				// If error was due to 416 already handled above we shouldn't get here, so treat genuinely as failure
				failed = true;
				toast('error', `Download failed at chunk ${index + 1}. Please retry.`);
				logger.error(`Aborting download after repeated failures on chunk ${index}: ${err.message}`);
				break;
			}
		}

		if (failed) return;

		try {
			// Assemble
			const totalLength = chunkBuffers.reduce((sum, b) => sum + (b?.byteLength || 0), 0);
			if (serverReportedTotalChunks != null && chunkBuffers.length !== serverReportedTotalChunks) {
				logger.warn(`Downloaded ${chunkBuffers.length} / ${serverReportedTotalChunks} expected chunks.`);
			}
			if (share.size && share.size !== totalLength) {
				const diff = Math.abs(share.size - totalLength);
				const pct = ((diff / share.size) * 100).toFixed(2);
				if (diff > share.size * 0.01) { // >1% difference
					logger.warn(`Size mismatch: meta size=${share.size} merged size=${totalLength} (diff ${diff} bytes, ${pct}%)`);
				} else {
					logger.info(`Minor size variance (${pct}%) within tolerance.`);
				}
			}
			const merged = new Uint8Array(totalLength);
			let offset = 0;
			for (const b of chunkBuffers) {
				if (!b) continue;
				merged.set(new Uint8Array(b), offset);
				offset += b.byteLength;
			}

			// Optional integrity check if hash present
			if (share.contentHash && window.crypto?.subtle) {
				try {
					const digest = await window.crypto.subtle.digest('SHA-256', merged.buffer);
					const hex = Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
					if (hex !== share.contentHash) {
						toast('error', 'Integrity check failed. File may be corrupted.');
						logger.error(`Integrity mismatch. Expected ${share.contentHash} got ${hex}`);
						return;
					}
					logger.info('Integrity check passed.');
				} catch (err) {
					logger.warn('Integrity check failed to run: ' + err.message);
				}
			}

			const blob = new Blob([merged.buffer], { type: 'application/octet-stream' });
			const link = document.createElement('a');
			link.href = URL.createObjectURL(blob);
			link.download = fileName;
			document.body.appendChild(link);
			link.click();
			document.body.removeChild(link);
			URL.revokeObjectURL(link.href);

			// Notify server download fully completed (for deleteAfterDownload / maxAccesses)
			try {
				const resp = await fetch(`${BASE_URL}/upload/mark-complete/${fileId}`, { method:'POST' });
				if(resp.ok){
					const json = await resp.json();
					if(json.deleted){
						toast('info', 'File deleted after download');
						setTimeout(()=> navigate('/upload'), 1500);
					}
				}
			} catch(e){
				logger.warn('mark-complete failed '+e.message);
			}
			setTimeout(() => setDownloadProgress(0), 1200);
		} catch (err) {
			toast('error', 'Failed to assemble file');
			logger.error('Failed merging chunks: ' + err.message);
		}
    } */
    const formatHtmlWithImageResize = (html) => {
        const container = document.createElement('div');
        container.innerHTML = html;
        const images = container.querySelectorAll('img');
        images.forEach(img => {
            img.style.maxWidth = '200px';
            img.style.height = 'auto';
        });
        return container.innerHTML;
    };
	if (isLoading) {
		return <LoadingSpinner/>
	}
	// Updated design with cleaner components and spacing
	return (
		<div
			className="min-h-screen flex items-center justify-center px-4"
			style={{
				background: 'var(--brand-bg-gradient, linear-gradient(to bottom right, #f8fafc,#fff))',
				color: 'var(--brand-text)',
				backgroundImage: 'var(--brand-background-image, none)',
				backgroundSize: 'cover',
				backgroundPosition: 'center',
				backgroundRepeat: 'no-repeat'
			}}
		>
			<SEOManager
				title={`Download Your File – Openbeam`}
				description={`Securely download your files with Openbeam. No registration required.`}
				keywords={`file download, secure file transfer, Openbeam`}
				canonical={`${CLIENT_URL}/download/${downloadingFile?.fileId}`}
			/>
			{/* Show logo if present in brand config */}
			<div className="absolute top-20 left-1/2 -translate-x-1/2 z-10 flex justify-center items-center">
				<div
					style={{
						width: '80px',
						height: '80px',
						backgroundImage: 'var(--brand-logo-url, none)',
						backgroundSize: 'contain',
						backgroundRepeat: 'no-repeat',
						backgroundPosition: 'center',
						borderRadius: '1rem',
					}}
				/>
			</div>
			{isLoading ? (
				<div className="text-center">
					<div className="animate-spin rounded-full h-14 w-14 border-t-4 border-primary-600 border-opacity-70 mx-auto mb-4" />
					<p className="text-gray-700 dark:text-gray-300">Loading your files...</p>
				</div>
			) : !share ? (
				<div className="text-center max-w-md">
					<LazyLoadImage src="/not-found-illustration.svg" alt="Not Found" className="w-48 mx-auto mb-6" effect='blur' />
					<h2 className="text-2xl font-bold text-gray-900 dark:text-white">Files Not Found</h2>
					<p className="mt-2 text-gray-600 dark:text-gray-400">
					    This link may have expired or been removed.
					</p>
					<Button className="mt-6" onClick={() => navigate('/upload')}>Upload New Files</Button>
				</div>
			) : (
				<div className="w-full max-w-xl">
					<motion.div
						initial={{ opacity: 0, y: 10 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.4 }}
						className="bg-white dark:bg-gray-900 shadow-lg rounded-xl p-6"
					>
					<h1 className="text-2xl font-semibold text-gray-900 dark:text-white text-center">
						{isUnlocked ? 'Download Your File' : 'Protected File Access'}
					</h1>
					<p className="text-center text-gray-600 dark:text-gray-400 mt-2 mb-6">
						{isUnlocked ? 'Ready to download' : 'Enter the password to access your file'}
					</p>

					{!isUnlocked && share.encrypted ? (
						<div className="space-y-4">
                            {unlockTime && unlockCountdown !== 'Unlocked!' ? (
                                <div className="text-center text-sm text-gray-500 dark:text-gray-400">
                                    File is locked. Available in {unlockCountdown}
                                </div>
                            ) : (
                                <>
                                    <Input
                                        type="password"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        error={passwordError}
                                        placeholder="Enter password"
                                        onKeyDown={(e) => e.key === 'Enter' && unlockFiles()}
                                    />
                                    <Button onClick={unlockFiles} fullWidth leftIcon={<Shield className="h-5 w-5" />}>
                                        Unlock File
                                    </Button>
                                </>
                            )}
                        </div>
					) : (
						<div>
							{share.note && (
								<div className="mb-4 bg-gray-100 dark:bg-gray-800 rounded-md p-3 text-sm text-gray-800 dark:text-gray-200">
									<div className="mb-4" dangerouslySetInnerHTML={{ __html: formatHtmlWithImageResize(share.note) }} />
								</div>
							)}

							<div className="flex items-center mb-4">
								<div className="h-10 w-10 bg-gray-100 dark:bg-gray-800 rounded flex items-center justify-center">
									<File className="h-5 w-5 text-gray-600 dark:text-gray-400" />
                                </div>
                                <div className="ml-3">
									<p className="text-sm font-medium text-gray-900 dark:text-white">
										{share.filename}
									</p>
									<p className="text-xs text-gray-500 dark:text-gray-400">{formatBytes(share.size)}</p>
								</div>
							</div>

							<Button
								fullWidth
								disabled={(unlockTime && unlockCountdown !== 'Unlocked!') || downloadProgress > 0 && downloadProgress < 100 }
								onClick={downloadInChunk}
								leftIcon={<Download className="h-5 w-5" />}
							>
								{downloadProgress > 0 && downloadProgress < 100 ? `Downloading... ${downloadProgress}%` : downloadingFile && downloadingFile.isLocked && unlockTime && unlockCountdown !== 'Unlocked!' ? `File is locked. Available in ${unlockCountdown}` : 'Download File'}
							</Button>

							{downloadProgress > 0 && downloadProgress < 100 && (
								<ProgressBar className="mt-4" value={downloadProgress} />
							)}

							<div className="mt-4 flex justify-center text-sm text-gray-500 dark:text-gray-400">
								<Clock className="h-4 w-4 mr-1" /> {expirationText}
							</div>
						</div>
					)}
					</motion.div>
				</div>
			)}
		</div>
	);

};

export default DownloadPage;
