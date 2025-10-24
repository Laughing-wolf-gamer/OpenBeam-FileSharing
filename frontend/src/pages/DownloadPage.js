import { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion,AnimatePresence } from 'framer-motion';
import { Download, Shield, Clock, File, Megaphone, X } from 'lucide-react';
import { formatBytes } from '../utils/fileUtils';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { ProgressBar } from '../components/ui/ProgressBar';
import { useDispatch, useSelector } from 'react-redux';
import { tryDecryptFile, tryDownloadFile } from '../store-slice/upload-slice';
import { useToast } from '../contexts/ToastingContext';
import { BASE_URL, CLIENT_URL } from '../config';
import logger from '../utils/logger.utils';

import LoadingSpinner from '../components/overlays/LoadingSpinner';
import { LazyLoadImage } from 'react-lazy-load-image-component';
import 'react-lazy-load-image-component/src/effects/blur.css';
import streamSaver from "streamsaver";
import SEOManager from '../hooks/SEOManager';
import { fetchBrandingPreset } from '../store-slice/branding-slice';
import NetworkStatusPopup from '../components/ui/NetworkStatusPopup';
import { useExpirationCountdown } from '../hooks/useExpirationCountdown';
import { useTheme } from '../contexts/ThemeContext';

const MAX_RETRIES_PER_CHUNK = 3;
const RETRY_BASE_DELAY_MS = 500;
const CHUNK_SIZE_DEFAULT = 1024 * 1024; // 1MB default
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
	}else{
		root.style.setProperty('--brand-logo-url', 'none');
	}
	if(cfg.backgroundImage){
		root.style.setProperty('--brand-background-image', `url(${cfg.backgroundImage})`);
	}else{
		root.style.setProperty('--brand-background-image', 'none');
	}
}

const DEFAULT_BRAND = {
	primaryColor:'#6366f1',
	backgroundStart:'#0f172a',
	backgroundEnd:'#1e293b',
	textColor:'#ffffff'
};

function PromoBanner() {
	const [visible, setVisible] = useState(() => {
		try {
			const until = Number(localStorage.getItem("promo:download:banner:hiddenUntil") || 0);
			return Date.now() > until;
		} catch {
			return true;
		}
	});

	const hideForDays = (days = 7) => {
		try {
			localStorage.setItem(
				"promo:download:banner:hiddenUntil",
				String(Date.now() + days * 86400000)
			);
		} catch(error) {
			logger.log("Failed to hide promo banner",error);
		} finally {
			setVisible(false);
		}
	};

	return (
		<AnimatePresence>
			{visible && (
				<motion.div
					initial={{ opacity: 0, y: -15 }}
					animate={{ opacity: 1, y: 0 }}
					exit={{ opacity: 0, y: -15 }}
					transition={{ duration: 0.3 }}
					className="mb-4"
				>
					<div className="relative overflow-hidden rounded-2xl border border-indigo-400/30 shadow-md bg-gradient-to-r from-indigo-600 via-indigo-500 to-fuchsia-500 text-white">
						{/* Decorative glow */}
						<div
							className="absolute inset-0 opacity-20 pointer-events-none"
							style={{
								backgroundImage:
								"radial-gradient(circle at 25% 25%, #fff, transparent 35%)",
							}}
						/>

						<div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-5 px-5 py-5 sm:px-8">
							{/* Left section */}
							<div className="flex items-start gap-4">
								<div className="shrink-0 mt-0.5">
									<Megaphone className="h-6 w-6 text-white drop-shadow-sm" />
								</div>
								<div>
									<div className="font-semibold text-lg leading-tight">
										Enjoying OpenBeam?
									</div>
									<div className="text-sm opacity-90 leading-snug mt-1">
										Fast, secure file sharing. Upload your files instantly or
										create a free account to track and manage your transfers.
									</div>
								</div>
							</div>

							{/* Right section */}
							<div className="flex flex-col sm:items-center sm:justify-end gap-3 mt-3 sm:mt-0">
								<a
									href="/upload"
									target="_blank"
									className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-white text-indigo-700 hover:bg-gray-100 text-sm font-medium transition min-w-[140px]"
								>
									Upload Files
								</a>
								<a
									href="/signup"
									className="inline-flex items-center justify-center px-4 py-2 rounded-lg border border-white/70 text-white hover:bg-white/10 text-sm font-medium transition min-w-[140px]"
								>
									Create Account
								</a>
							</div>


							{/* Dismiss button */}
							<button
								onClick={() => hideForDays(1)}
								className="absolute top-3 left-3 p-1.5 rounded-full bg-white/10 hover:bg-white/20 transition"
								aria-label="Dismiss banner"
							>
								<X className="h-4 w-4 text-white" />
							</button>
						</div>
					</div>
				</motion.div>
			)}
		</AnimatePresence>
	);
}

export const DownloadPage = () => {
    const { id } = useParams();
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { isLoading, downloadingFile, error } = useSelector(state => state.uploads);
    const { preset } = useSelector((state) => state.branding);
    const { toast } = useToast();
    const { isDarkMode } = useTheme();

    const [share, setShare] = useState(null);
    const [password, setPassword] = useState('');
    const [passwordError, setPasswordError] = useState('');
    const [isUnlocked, setIsUnlocked] = useState(false);
    const [downloadProgress, setDownloadProgress] = useState(0);
    const [unlockTime, setUnlockTime] = useState(null);
    const [isPasswordCorrect, setIsPasswordCorrect] = useState(false);
    const [unlockCountdown, setUnlockCountdown] = useState('');
    const [requiredAccess, setRequiredAccess] = useState(false);
    const [requestAccessLoading, setRequestAccessLoading] = useState(false);
    const [otpSentAccess, setOtpSentAccess] = useState(false);
    const [accessOtp, setAccessOtp] = useState('');
    const [otp, setOtp] = useState('');
    const [accessOtpError, setAccessOtpError] = useState('');
    const [isAccessVerified, setIsAccessVerified] = useState(false);

    const expirationText = useExpirationCountdown(downloadingFile?.expiresAt);

    // Memoize share object
    const memoizedShare = useMemo(() => downloadingFile, [downloadingFile]);

    const fetchExpirationTime = useCallback(async () => {
        setShare(memoizedShare);
        if (!memoizedShare) return;
        if (!memoizedShare.encrypted) {
            setIsUnlocked(true);
        }		
    }, [memoizedShare]);

    useEffect(() => {
        if (downloadingFile) {
            fetchExpirationTime();
            setRequiredAccess(downloadingFile?.requiredAccess);
        }
    }, [downloadingFile, fetchExpirationTime]);

    useEffect(() => {
        if (id) {
            dispatch(tryDownloadFile(id));
			
        }
    }, [id, dispatch]);

    useEffect(() => {
        if (downloadingFile) {
            const params = new URLSearchParams(window.location.search);
            const brandToken = params.get('brand');
            if (brandToken && brandToken.startsWith('P')) {
                const brandId = brandToken.slice(1);
                dispatch(fetchBrandingPreset(brandId));
            }
        }
    }, [id, downloadingFile, dispatch]);

    useEffect(() => {
        if (preset && downloadingFile) {
            applyBrandConfig({
                primaryColor: preset.primaryColor,
                backgroundStart: preset.backgroundStart,
                backgroundEnd: preset.backgroundEnd,
                textColor: preset.textColor,
                logoUrl: preset.logoUrl,
                backgroundImage: preset.backgroundUrl
            });
        } else {
            applyBrandConfig(DEFAULT_BRAND);
        }
    }, [preset, downloadingFile]);

    useEffect(() => {
        if (downloadingFile) {
            setIsUnlocked(!downloadingFile?.encrypted);
            setIsPasswordCorrect(downloadingFile?.encrypted ? false : true);
        }
    }, [downloadingFile]);

    useEffect(() => {
        if (error) {
            setPasswordError(error);
        }
    }, [error]);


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

    const unlockFiles = useCallback(async () => {
        if (!share || !share.encrypted || isPasswordCorrect) return;
		try {
        	const response = await dispatch(tryDecryptFile({id,password})).unwrap()
			if(response?.data.unlocked){
				logger.log("File unlock status",response);
				setIsPasswordCorrect(true);
				toast('success', 'File unlocked successfully!');
			}else{
				logger.log("File unlock status",response);
				setIsPasswordCorrect(false);
				toast('warning', 'Invalid Password!');
			}
		} catch (error) {
			logger.log("Failed to decrypt file:", error)
			setIsPasswordCorrect(downloadingFile?.encrypted ? false : true);
			toast('error', 'Failed to decrypt file');
		}
    }, [share, isPasswordCorrect, dispatch, id, password, downloadingFile, toast]);

    const downloadInChunk = useCallback(async () => {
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
			const metaRes = await fetch(`${BASE_URL}/downloads/chunk-metadata/${fileId}`);
			if (metaRes.ok) {
				const meta = await metaRes.json();
				authoritativeTotalChunks = meta.totalChunks;
				authoritativeChunkSize = meta.chunkSize;
				authoritativeSize = meta.size;
				logger.info(`Using authoritative metadata: totalChunks=${authoritativeTotalChunks} size=${authoritativeSize}`);
			} else {
				logger.error('Metadata fetch failed status=' + metaRes.status);
				toast('warning', 'Failed to fetch file metadata.');
			}
		} catch (e) {
			logger.error('Metadata fetch error: ' + e.message);
			toast('warning', 'Failed to fetch file metadata.');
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
					const res = await fetch(`${BASE_URL}/downloads/download-chunk/${fileId}/${index}`, { signal: controller.signal });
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
			const resp = await fetch(`${BASE_URL}/downloads/mark-complete/${fileId}`, { method: 'POST' });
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
	}, [share, unlockTime, unlockCountdown, toast, downloadingFile, navigate]);

    const formatHtmlWithImageResize = useCallback((html) => {
        const container = document.createElement('div');
        container.innerHTML = html;
        const images = container.querySelectorAll('img');
        images.forEach(img => {
            img.style.maxWidth = '200px';
            img.style.height = 'auto';
        });
        return container.innerHTML;
    }, []);

    const requestAccess = useCallback(async () => {
		if(!requiredAccess || requestAccessLoading || otpSentAccess) return;
		setRequestAccessLoading(true);
		try {
			const resp = await fetch(`${BASE_URL}/downloads/request-access/${id}`, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
				},
			});
			if (resp.ok) {
				const json = await resp.json();
				if (json.otpSent) {
					setOtpSentAccess(true);
					setOtp(json.otp);
					toast('success', 'Request access Sent');
				}
			}
		} catch (error) {
			toast('error', 'Failed to request access');
		} finally {
			setRequestAccessLoading(false);
		}
	}, [requiredAccess, requestAccessLoading, otpSentAccess, id, toast]);

	const verifyAccessOtp = useCallback(async () => {
		if (!accessOtp) {
			setAccessOtpError('Please enter the OTP');
			return;
		}
		setAccessOtpError('');
		if(accessOtp !== otp){
			setAccessOtpError('Invalid OTP');
			return;
		}
		setIsAccessVerified(true);
		setRequiredAccess(false);
		setOtp('');
		setOtpSentAccess(false);
		
		toast('success', 'Access granted');
	}, [accessOtp, otp, toast]);

	// Compute background style based on brand image presence and theme
	const bgStyle = useMemo(() => {
       const root = document.documentElement;
       const hasBrandImage =
           getComputedStyle(root).getPropertyValue('--brand-background-image').trim() !== 'none';
       // Choose gradient based on theme when there's no background image
       const fallbackGradient = isDarkMode
           ? 'linear-gradient(135deg, #0f172a, #1e293b)' // dark
           : 'linear-gradient(to bottom right, #f8fafc, #ffffff)'; // light
       return hasBrandImage
           ? {
               color: 'var(--brand-text)',
               backgroundImage: 'var(--brand-background-image)',
               backgroundSize: 'cover',
               backgroundPosition: 'center',
               backgroundRepeat: 'no-repeat',
             }
           : {
               color: 'var(--brand-text)',
               background: fallbackGradient,
             };
   }, [isDarkMode, preset]);

    if (isLoading) {
		return <LoadingSpinner/>
	}
	return (
		<div className="min-h-screen flex items-center justify-center px-4" style={bgStyle}>
			<NetworkStatusPopup />
			<SEOManager
				title={`Download Your File – Openbeam`}
				description={`Securely download your files with Openbeam. No registration required.`}
				keywords={`file download, secure file transfer, Openbeam`}
				canonical={`${CLIENT_URL}/download/${downloadingFile?.fileId}`}
			/>
			{/* Expiration/Unlock Time - Top & Bold, Responsive */}
			<div className={`fixed bottom-0 left-0 w-full z-50 flex justify-center`}>
				<div className="w-full flex justify-center items-center py-3 px-2 sm:py-4 sm:px-0">
					<span className="text-base sm:text-xl font-bold text-primary-700 dark:text-primary-400 bg-primary-100 dark:bg-primary-900 rounded-lg px-3 sm:px-6 py-2 shadow w-full max-w-xs sm:max-w-md text-center">
						<Clock className="h-5 w-5 inline-block mr-2 align-middle" />
						{unlockTime && unlockCountdown !== 'Unlocked!' ? `Unlocks in ${unlockCountdown}` : expirationText}
					</span>
				</div>
			</div>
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
				<div className="flex flex-col items-center w-full">
					<div className="text-center max-w-md">
						<LazyLoadImage src="/not-found-illustration.svg" alt="Not Found" className="w-48 mx-auto mb-6" effect='blur' />
						<h2 className="text-2xl font-bold text-gray-900 dark:text-white">Files Not Found</h2>
						<p className="mt-2 text-gray-600 dark:text-gray-400">
							This link may have expired or been removed.
						</p>
						<Button className="mt-6" onClick={() => navigate('/upload')}>Upload New Files</Button>
					</div>
					<div className="w-full mt-4">
						<PromoBanner />
					</div>
				</div>
			) : (
				<div className="w-full max-w-xl mx-auto px-2 sm:px-0">
				<PromoBanner />
				<motion.div
					initial={{ opacity: 0, y: 10 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.4 }}
					className="bg-white dark:bg-gray-900 shadow-lg rounded-xl p-4 sm:p-6"
				>
					<h1 className="text-2xl font-semibold text-gray-900 dark:text-white text-center">
						{isUnlocked ? 'Download Your File' : 'Protected File Access'}
					</h1>
					<p className="text-center text-gray-600 dark:text-gray-400 mt-2 mb-6">
						{isUnlocked ? 'Ready to download' : 'Enter the password to access your file'}
					</p>

					{(!isPasswordCorrect && share?.encrypted) ? (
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
					) : requiredAccess && !isAccessVerified ?  
					(
						<div className="space-y-4">
							{!otpSentAccess && !isAccessVerified ? (
								<Button onClick={requestAccess} isLoading={requestAccessLoading} fullWidth leftIcon={<Shield className="h-5 w-5" />}>Request Access</Button>
							) : !isAccessVerified ? (
								<div>
									<Input
										type="text"
										value={accessOtp}
										onChange={e => setAccessOtp(e.target.value)}
										placeholder="Enter OTP"
										maxLength={6}
										error={accessOtpError}
									/>
									<Button onClick={verifyAccessOtp} fullWidth leftIcon={<Shield className="h-5 w-5" />}>Verify OTP</Button>
									{accessOtpError && <div className="text-red-600 text-xs mt-1">{accessOtpError}</div>}
								</div>
							) : (
								<div className="text-green-600 text-center font-semibold mb-4">Access Verified</div>
							)}
							{/* Show download section only after access verified */}
							{isAccessVerified && (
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
						</div>
					):
					(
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
