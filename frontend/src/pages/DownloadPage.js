import { useState, useEffect, useCallback, useMemo, lazy, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Clock, Sparkles } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { tryDecryptFile, tryDownloadFile, updateDownloadingFileLocation } from '../store-slice/upload-slice';
import { BASE_URL, CLIENT_URL } from '../config';
import logger from '../utils/logger.utils';
import { isBrowser } from '../utils/browser';
import { useToast } from '../hooks/use-toast';

import streamSaver from "streamsaver";
import SEOManager from '../hooks/SEOManager';
import { fetchBrandingPreset } from '../store-slice/branding-slice';
import { useExpirationCountdown } from '../hooks/useExpirationCountdown';
import { useTheme } from '../contexts/ThemeContext';
import { Button } from '../components/ui/Button';
import { useAuth } from '../contexts/AuthContext';
import { formatEta } from '../utils/fileUtils';
import useFileAccessRequest from '../hooks/useFileAccessRequest';
import { useGeoLocation } from '../hooks/useGeoLocation';


const LoadingSpinner = lazy(()=> import('../components/overlays/LoadingSpinner')) 
const DownloadCard = lazy(()=> import('../components/download/DownloadCard')) 
const NotFoundSection = lazy(()=> import('../components/download/NotFoundSection')) 
const PromoBanner = lazy(()=> import('../components/download/PromoBanner')) 
const UploadFeedbackPopup = lazy(()=> import('../components/feedback/UploadFeedbackPopup')) 

const MAX_RETRIES_PER_CHUNK = 3;
const RETRY_BASE_DELAY_MS = 500;
const CHUNK_SIZE_DEFAULT = 1024 * 1024;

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


export const DownloadPage = () => {
	const geoOptions = useMemo(() => ({
		enableHighAccuracy: false,
	}), []);
	const{
		location, 
		error: geoError
	} = useGeoLocation(geoOptions);
    const { id } = useParams();
    const dispatch = useDispatch();
    const navigate = useNavigate();
	const downloadStartTimeRef = useRef(0);
	const lastSpeedCheckAtRef = useRef(0);
	const SLOW_SPEED_THRESHOLD_MBPS = 0.25;
	const SPEED_CHECK_INTERVAL_MS = 10000;
	const downloadStartTime = performance.now();
	let lastSpeedCheckAt = downloadStartTime;

	const speedSamplesRef = useRef([]);
	const MAX_CONCURRENT_REF = useRef(3);
	
    const { isLoading, downloadingFile, error } = useSelector(state => state.uploads);
    const { preset } = useSelector((state) => state.branding);
    const { toast } = useToast();
    const { isDarkMode } = useTheme();
	const { user } = useAuth();

    const [share, setShare] = useState(null);
    const [password, setPassword] = useState('');
    const [passwordError, setPasswordError] = useState('');
    const [isUnlocked, setIsUnlocked] = useState(false);
    const [downloadProgress, setDownloadProgress] = useState(0);
    const [unlockTime, setUnlockTime] = useState(null);
    const [isPasswordCorrect, setIsPasswordCorrect] = useState(false);
    const [unlockCountdown, setUnlockCountdown] = useState('');
	const [requiredAccess, setRequiredAccess] = useState(false);
    const [accessOtp, setAccessOtp] = useState('');
	const [otp, setOtp] = useState('');
	const [accessOtpError, setAccessOtpError] = useState('');
	const [isAccessVerified, setIsAccessVerified] = useState(false);
	const [showFeedback, setShowFeedback] = useState(false);
	const [attemptForFeedback, setAttemptForFeedback] = useState(null);
	const [downloadSpeed,setDownloadSpeed] = useState(null);
	const [downloadEta, setDownloadEta] = useState(null);
	
	const {
		requestAccess: rawRequestAccess,
		requestAccessLoading,
		otpSentAccess,
		resetAccessState,
		otp: serverOtp,
	} = useFileAccessRequest(id, toast);

	const expirationText = useExpirationCountdown(downloadingFile?.expiresAt);

    const fetchExpirationTime = useCallback(async () => {
        setShare(downloadingFile);
        if (!downloadingFile) return;
        if (!downloadingFile.encrypted) {
            setIsUnlocked(true);
        }
    }, [downloadingFile]);

    useEffect(() => {
        if (downloadingFile) {
            fetchExpirationTime();
            setRequiredAccess(downloadingFile?.requiredAccess);
        }
    }, [downloadingFile, fetchExpirationTime]);

    useEffect(() => {
		dispatch(
			tryDownloadFile(id)
		);
	}, []);
	useEffect(()=>{
		if(location){
			dispatch(updateDownloadingFileLocation({id, location}))
		}
	},[location]);
    useEffect(() => {
		if(!isBrowser) return;
        if (downloadingFile) {
            const params = new URLSearchParams(window.location.search);
            const brandToken = params.get('brand');
            if (brandToken && brandToken.startsWith('P')) {
                const brandId = brandToken.slice(1);
                dispatch(fetchBrandingPreset(brandId));
            }
        }
    }, [downloadingFile]);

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


	const isExpiredNow = useMemo(()=> expirationText === 'Expired', [expirationText]);
    useEffect(() => {
        if (downloadingFile?.isLocked && downloadingFile?.unlockTime) {
            const unlockDate = new Date(downloadingFile.unlockTime);
            setUnlockTime(unlockDate);
            let intervalId;
            const updateCountdown = () => {
                const now = new Date();
                const diff = unlockDate.getTime() - now.getTime();

                if (diff > 0) {
                    const hours = Math.floor(diff / (1000 * 60 * 60));
                    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
                    const seconds = Math.floor((diff % (1000 * 60)) / 1000);

                    setUnlockCountdown(`${hours}h ${minutes}m ${seconds}s`);
                    setIsUnlocked(false);
                } else {
                    setUnlockCountdown('Unlocked!');
                    setIsUnlocked(true);
                    clearInterval(intervalId);
                }
            };

            updateCountdown();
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
				toast({
					title: "Success",
					description: "File unlocked successfully!",
					variant: "success",
				});
			}else{
				logger.log("File unlock status",response);
				setIsPasswordCorrect(false);
				toast({
					title: "Warning",
					description: "Invalid Password!",
					variant: "destructive",
				});
			}
		} catch (error) {
			logger.log("Failed to decrypt file:", error)
			setIsPasswordCorrect(downloadingFile?.encrypted ? false : true);
			toast({
				title: "Error",
				description: "Failed to decrypt file",
				variant: "destructive",
			});
		}
    }, [share, isPasswordCorrect, dispatch, id, password, downloadingFile, toast]);

	

	
	const resetDownloadStats = () => {
		setDownloadProgress(0);
		setDownloadSpeed(0);
		setDownloadEta("");

		downloadStartTimeRef.current = 0;
		lastSpeedCheckAtRef.current = 0;
	};


	const checkDownloadSpeed = (receivedBytes, totalBytes) => {
		if (!receivedBytes || !totalBytes) return;

		const now = performance.now();

		// store sample
		speedSamplesRef.current.push({ time: now, bytes: receivedBytes });

		// keep last 5 seconds
		speedSamplesRef.current = speedSamplesRef.current.filter(
			s => now - s.time < 5000
		);

		if (speedSamplesRef.current.length < 2) return;

		const first = speedSamplesRef.current[0];
		const last = speedSamplesRef.current[speedSamplesRef.current.length - 1];

		const bytesDiff = last.bytes - first.bytes;
		const timeDiff = (last.time - first.time) / 1000;

		if (timeDiff <= 0) return;

		const mbPerSecond = (bytesDiff / timeDiff) / (1024 * 1024);

		setDownloadSpeed(mbPerSecond.toFixed(2));

		// Adaptive concurrency
		if (mbPerSecond > 5) MAX_CONCURRENT_REF.current = 8;
		else if (mbPerSecond > 2) MAX_CONCURRENT_REF.current = 5;
		else if (mbPerSecond > 1) MAX_CONCURRENT_REF.current = 3;
		else MAX_CONCURRENT_REF.current = 2;

		// ETA
		const remainingBytes = Math.max(0, totalBytes - receivedBytes);
		const secondsLeft = remainingBytes / (mbPerSecond * 1024 * 1024);
		setDownloadEta(formatEta(secondsLeft));

		// Slow warning
		if (mbPerSecond < 0.25) {
			toast({
				title: "Slow connection detected",
				description: `Speed: ${mbPerSecond.toFixed(2)} MB/s`,
				variant: "warning",
			});
		}
	};
	const downloadInChunk = useCallback(async () => {
		if (!share) {
			toast({
				title: "Error",
				description: "File is not found!",
				variant: "destructive",
			});
			return;
		}
		if (!share.fileUrl) {
			toast({
				title: "Error",
				description: "File URL not found!",
				variant: "destructive",
			});
			return;
		}
		if (unlockTime && unlockCountdown !== 'Unlocked!') {
			toast({
				title: "Error",
				description: "File is Locked!",
				variant: "destructive",
			});
			return;
		}

		

		

		const fileId = downloadingFile.fileId;
		const fileName = share.filename;

		let authoritativeTotalChunks = null;
		let authoritativeChunkSize = null;
		let authoritativeSize = null;
		downloadStartTimeRef.current = performance.now();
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
				toast({
					title: "Warning",
					description: "Failed to fetch file metadata.",
					variant: "destructive",
				});
			}
		} catch (e) {
			logger.error('Metadata fetch error: ', e);
			toast({
				title: "Warning",
				description: "Failed to fetch file metadata.",
				variant: "destructive",
			});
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

		const useStreaming = (share.size && share.size > 1e9);

		if (useStreaming) {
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
					checkDownloadSpeed(receivedBytes,totalSizeFromProgress);
				}

				await writer.close();
				toast({
					title: "Success",
					description: "Download complete!",
					variant: "success",
				});
				setAttemptForFeedback({
					_id: '',
					userId: user?._id || user?.id || '',
					shareIds: downloadingFile?.fileId ? [downloadingFile.fileId] : [],
				});
				setShowFeedback(true);
			} catch (err) {
				toast({
					title: "Error",
					description: `Download failed: ${err.message}`,
					variant: "destructive",
				});
				logger.error(`Streaming download failed: ${err.message}`);
				await writer.abort(err);
			} finally {
				setDownloadProgress(0);
				resetDownloadStats();
			}
		} else {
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
						toast({
							title: "Error",
							description: `Chunk ${index + 1} missing.`,
							variant: "destructive",
						});
						break;
					}

					chunkBuffers[index] = buffer;
					receivedBytes += buffer.byteLength;
					index++;

					const progress = totalSizeFromProgress > 0
						? Math.min(100, Math.round((receivedBytes / totalSizeFromProgress) * 100))
						: 0;
					setDownloadProgress(progress);
					checkDownloadSpeed(receivedBytes,totalSizeFromProgress);
				} catch (err) {
					failed = true;
					toast({
						title: "Error",
						description: `Download failed at chunk ${index + 1}.`,
						variant: "destructive",
					});
					logger.error(`Failed at chunk ${index}: ${err.message}`);
					resetDownloadStats();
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

				toast({
					title: "Success",
					description: "Download complete!",
					variant: "success",
				});
				setAttemptForFeedback({
					_id: '',
					userId: user?._id || user?.id || '',
					shareIds: downloadingFile?.fileId ? [downloadingFile.fileId] : [],
				});
				setShowFeedback(true);
			} catch (err) {
				logger.error('Failed merging chunks: ',err);
				toast({
					title: "Error",
					description: "Failed to assemble file",
					variant: "destructive",
				});
			} finally {
				setDownloadProgress(0);
				resetDownloadStats();
			}
		}
		try {
			const resp = await fetch(`${BASE_URL}/downloads/mark-complete/${fileId}`, { method: 'POST' });
			if (resp.ok) {
				const json = await resp.json();
				if (json.deleted) {
					toast({
						title: "Info",
						description: "File deleted after download",
						variant: "info",
					});
					setTimeout(() => navigate('/upload'), 1000);
				}
			}else{
				logger.warn('mark-complete failed status=' + resp.status);
				toast({
					title: "Warning",
					description: "Could not confirm download completion with server.",
					variant: "destructive",
				});
			}
		} catch (e) {
			logger.warn('mark-complete failed ' + e.message);
			toast({
				title: "Warning",
				description: "Could not confirm download completion with server.",
				variant: "destructive",
			});
		}finally{
			setDownloadProgress(0);
			resetDownloadStats();
		}
	}, [share, unlockTime, unlockCountdown, downloadingFile]);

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
		if (!requiredAccess || requestAccessLoading || otpSentAccess) return;
		await rawRequestAccess();
	}, [requiredAccess, requestAccessLoading, otpSentAccess, rawRequestAccess]);

	const verifyAccessOtp = useCallback(async () => {
		if (!accessOtp) {
			setAccessOtpError('Please enter the OTP');
			return;
		}
		setAccessOtpError('');
		const expectedOtp = serverOtp || otp;
		if(accessOtp !== expectedOtp){
			setAccessOtpError('Invalid OTP');
			return;
		}
		setIsAccessVerified(true);
		setRequiredAccess(false);
		setOtp('');
		resetAccessState();
		toast({
			title: "Success",
			description: "Access granted",
			variant: "success",
		});
	}, [accessOtp, otp, serverOtp, toast, resetAccessState]);

	const closeFeedback = () => {
		setShowFeedback(false);
		setAttemptForFeedback(null);
	};

	const openFeedback = () => {
		setAttemptForFeedback({
			_id: '',
			userId: user?._id || user?.id || '',
			shareIds: downloadingFile?.fileId ? [downloadingFile.fileId] : [],
		});
		setShowFeedback(true);
	};

	const bgStyle = useMemo(() => {
		if (preset) {
			const root = document.documentElement;
			const hasBrandImage = getComputedStyle(root).getPropertyValue('--brand-background-image').trim() !== 'none';
			if (hasBrandImage) {
				return {
					color: 'var(--brand-text)',
					backgroundImage: 'var(--brand-background-image)',
					backgroundSize: 'cover',
					backgroundPosition: 'center',
					backgroundRepeat: 'no-repeat',
					backgroundColor: 'var(--brand-primary)',
				};
			} else {
				return {
					color: 'var(--brand-text)',
					background: 'var(--brand-bg-gradient)',
					backgroundColor: 'var(--brand-primary)',
				};
			}
		}
		// Fallback to default logic if no preset
		const fallbackGradient = isDarkMode
			? 'linear-gradient(135deg, #0f172a, #1e293b)'
			: 'linear-gradient(to bottom right, #f8fafc, #ffffff)';
		return {
			color: 'var(--brand-text)',
			background: fallbackGradient,
		};
	}, [isDarkMode, preset]);
	return (
		<div className="min-h-screen flex items-center justify-center px-4" style={bgStyle}>
			<SEOManager
				pageType='download'
				title={`Download Your File – Openbeam`}
				description={`Securely download your files with Openbeam. No registration required.`}
				keywords={`file download, secure file transfer, Openbeam download, fast file sharing`}
				canonical={`${CLIENT_URL}/download/${downloadingFile?.fileId}`}
			/>
			<div className={`fixed bottom-0 left-0 w-full z-50 flex justify-center`}>
				<div className="w-full flex justify-center items-center py-3 px-2 sm:py-4 sm:px-0">
					<span className="text-base sm:text-xl font-bold text-primary-700 dark:text-primary-400 bg-primary-100 dark:bg-primary-900 rounded-lg px-3 sm:px-6 py-2 shadow w-full max-w-xs sm:max-w-md text-center">
						<Clock className="h-5 w-5 inline-block mr-2 align-middle" />
						{unlockTime && unlockCountdown !== 'Unlocked!' ? `Unlocks in ${unlockCountdown}` : expirationText}
					</span>
				</div>
			</div>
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
						<NotFoundSection navigate={navigate}/>
					) : (
					<div className="w-full max-w-screen-lg mx-auto px-2 sm:px-0">
						<PromoBanner />
						{isExpiredNow && downloadProgress > 0 && (
							<div className="mb-3 rounded-lg border border-amber-400 bg-amber-50 text-amber-900 px-3 py-2 text-xs sm:text-sm">
								<div className="font-semibold mb-1">
									This file has already expired
								</div>
								<div>
									You can finish this download, but after it completes the file will be deleted and no longer available.
								</div>
							</div>
						)}
						<div>
						<motion.div
							initial={{ opacity: 0, y: 10 }}
							animate={{ opacity: 1, y: 0 }}
							transition={{ duration: 0.4 }}
						>
							<DownloadCard
								downloadSpeed = {downloadSpeed}
								downloadEta={downloadEta}
								isUnlocked={isUnlocked}
								isPasswordCorrect={isPasswordCorrect}
								share={share}
								encrypted={share?.encrypted}
								unlockTime={unlockTime}
								unlockCountdown={unlockCountdown}
								password={password}
								setPassword={setPassword}
								passwordError={passwordError}
								unlockFiles={unlockFiles}
								requiredAccess={requiredAccess}
								isAccessVerified={isAccessVerified}
								otpSentAccess={otpSentAccess}
								requestAccess={requestAccess}
								requestAccessLoading={requestAccessLoading}
								accessOtp={accessOtp}
								setAccessOtp={setAccessOtp}
								verifyAccessOtp={verifyAccessOtp}
								accessOtpError={accessOtpError}
								otp={otp}
								formatHtmlWithImageResize={formatHtmlWithImageResize}
								downloadProgress={downloadProgress}
								downloadInChunk={downloadInChunk}
								expirationText={expirationText}
							/>
						</motion.div>
						<div className="mt-4">
							<div className="w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 shadow-sm p-4 flex flex-col gap-2">
								<div className="flex items-center gap-2">
									<Sparkles className="h-4 w-4 text-primary-500" />
									<div>
										<p className="text-sm font-medium text-slate-900 dark:text-slate-50">
											How was your download experience?
										</p>
										<p className="text-xs text-slate-500 dark:text-slate-400">
											Share quick feedback to help us improve OpenBeam.
										</p>
									</div>
								</div>
								<Button
									variant="primary"
									className="mt-2 w-full sm:w-auto"
									onClick={openFeedback}
									disabled={!downloadingFile}
								>
									Give Feedback
								</Button>
							</div>
						</div>
					</div>
				</div>
			)}
			{showFeedback && (
				<UploadFeedbackPopup
					open={showFeedback}
					onClose={closeFeedback}
					attempt={attemptForFeedback}
				/>
			)}
		</div>
	);
};

export default DownloadPage;

/*  
import { useState, useEffect, useCallback, useMemo, lazy, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Clock, Sparkles } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { tryDecryptFile, tryDownloadFile, updateDownloadingFileLocation } from '../store-slice/upload-slice';
import { BASE_URL, CLIENT_URL } from '../config';
import logger from '../utils/logger.utils';
import { isBrowser } from '../utils/browser';
import { useToast } from '../hooks/use-toast';

import streamSaver from "streamsaver";
import SEOManager from '../hooks/SEOManager';
import { fetchBrandingPreset } from '../store-slice/branding-slice';
import { useExpirationCountdown } from '../hooks/useExpirationCountdown';
import { useTheme } from '../contexts/ThemeContext';
import { Button } from '../components/ui/Button';
import { useAuth } from '../contexts/AuthContext';
import { formatEta } from '../utils/fileUtils';
import useFileAccessRequest from '../hooks/useFileAccessRequest';
import { useGeoLocation } from '../hooks/useGeoLocation';


const LoadingSpinner = lazy(()=> import('../components/overlays/LoadingSpinner')) 
const DownloadCard = lazy(()=> import('../components/download/DownloadCard')) 
const NotFoundSection = lazy(()=> import('../components/download/NotFoundSection')) 
const PromoBanner = lazy(()=> import('../components/download/PromoBanner')) 
const UploadFeedbackPopup = lazy(()=> import('../components/feedback/UploadFeedbackPopup')) 

const MAX_RETRIES_PER_CHUNK = 3;
const RETRY_BASE_DELAY_MS = 500;
const CHUNK_SIZE_DEFAULT = 1024 * 1024; // 1MB default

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


export const DownloadPage = () => {
	const geoOptions = useMemo(() => ({
		enableHighAccuracy: false,
	}), []);
	const{
		location, 
		error: geoError
	} = useGeoLocation(geoOptions);
    const { id } = useParams();
    const dispatch = useDispatch();
    const navigate = useNavigate();
	const downloadStartTimeRef = useRef(0);
	const lastSpeedCheckAtRef = useRef(0);
	const SLOW_SPEED_THRESHOLD_MBPS = 0.25;
	const SPEED_CHECK_INTERVAL_MS = 10000;
	const downloadStartTime = performance.now();
	let lastSpeedCheckAt = downloadStartTime;

	const speedSamplesRef = useRef([]);
	const MAX_CONCURRENT_REF = useRef(3);
	
    const { isLoading, downloadingFile, error } = useSelector(state => state.uploads);
    const { preset } = useSelector((state) => state.branding);
    const { toast } = useToast();
    const { isDarkMode } = useTheme();
	const { user } = useAuth();

    const [share, setShare] = useState(null);
    const [password, setPassword] = useState('');
    const [passwordError, setPasswordError] = useState('');
    const [isUnlocked, setIsUnlocked] = useState(false);
    const [downloadProgress, setDownloadProgress] = useState(0);
    const [unlockTime, setUnlockTime] = useState(null);
    const [isPasswordCorrect, setIsPasswordCorrect] = useState(false);
    const [unlockCountdown, setUnlockCountdown] = useState('');
	const [requiredAccess, setRequiredAccess] = useState(false);
    const [accessOtp, setAccessOtp] = useState('');
	const [otp, setOtp] = useState('');
	const [accessOtpError, setAccessOtpError] = useState('');
	const [isAccessVerified, setIsAccessVerified] = useState(false);
	const [showFeedback, setShowFeedback] = useState(false);
	const [attemptForFeedback, setAttemptForFeedback] = useState(null);
	const [downloadSpeed,setDownloadSpeed] = useState(null);
	const [downloadEta, setDownloadEta] = useState(null);
	
	const {
		requestAccess: rawRequestAccess,
		requestAccessLoading,
		otpSentAccess,
		resetAccessState,
		otp: serverOtp,
	} = useFileAccessRequest(id, toast);

	const expirationText = useExpirationCountdown(downloadingFile?.expiresAt);

    const fetchExpirationTime = useCallback(async () => {
        setShare(downloadingFile);
        if (!downloadingFile) return;
        if (!downloadingFile.encrypted) {
            setIsUnlocked(true);
        }
    }, [downloadingFile]);

    useEffect(() => {
        if (downloadingFile) {
            fetchExpirationTime();
            setRequiredAccess(downloadingFile?.requiredAccess);
        }
    }, [downloadingFile, fetchExpirationTime]);

    useEffect(() => {
		dispatch(
			tryDownloadFile(id)
		);
	}, []);
	useEffect(()=>{
		if(location){
			dispatch(updateDownloadingFileLocation({id, location}))
		}
	},[location]);
    useEffect(() => {
		if(!isBrowser) return;
        if (downloadingFile) {
            const params = new URLSearchParams(window.location.search);
            const brandToken = params.get('brand');
            if (brandToken && brandToken.startsWith('P')) {
                const brandId = brandToken.slice(1);
                dispatch(fetchBrandingPreset(brandId));
            }
        }
    }, [id, downloadingFile,isBrowser]);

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


	const isExpiredNow = useMemo(()=> expirationText === 'Expired', [expirationText]);
    useEffect(() => {
        if (downloadingFile?.isLocked && downloadingFile?.unlockTime) {
            const unlockDate = new Date(downloadingFile.unlockTime);
            setUnlockTime(unlockDate);
            let intervalId;
            const updateCountdown = () => {
                const now = new Date();
                const diff = unlockDate.getTime() - now.getTime();

                if (diff > 0) {
                    const hours = Math.floor(diff / (1000 * 60 * 60));
                    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
                    const seconds = Math.floor((diff % (1000 * 60)) / 1000);

                    setUnlockCountdown(`${hours}h ${minutes}m ${seconds}s`);
                    setIsUnlocked(false);
                } else {
                    setUnlockCountdown('Unlocked!');
                    setIsUnlocked(true);
                    clearInterval(intervalId);
                }
            };

            updateCountdown();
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
				toast({
					title: "Success",
					description: "File unlocked successfully!",
					variant: "success",
				});
			}else{
				logger.log("File unlock status",response);
				setIsPasswordCorrect(false);
				toast({
					title: "Warning",
					description: "Invalid Password!",
					variant: "destructive",
				});
			}
		} catch (error) {
			logger.log("Failed to decrypt file:", error)
			setIsPasswordCorrect(downloadingFile?.encrypted ? false : true);
			toast({
				title: "Error",
				description: "Failed to decrypt file",
				variant: "destructive",
			});
		}
    }, [share, isPasswordCorrect, dispatch, id, password, downloadingFile, toast]);

	

	
	const resetDownloadStats = () => {
		setDownloadProgress(0);
		setDownloadSpeed(0);
		setDownloadEta("");

		downloadStartTimeRef.current = 0;
		lastSpeedCheckAtRef.current = 0;
	};


	const checkDownloadSpeed = (receivedBytes, totalBytes) => {
		if (!receivedBytes || !totalBytes) return;

		const now = performance.now();

		// store sample
		speedSamplesRef.current.push({ time: now, bytes: receivedBytes });

		// keep last 5 seconds
		speedSamplesRef.current = speedSamplesRef.current.filter(
			s => now - s.time < 5000
		);

		if (speedSamplesRef.current.length < 2) return;

		const first = speedSamplesRef.current[0];
		const last = speedSamplesRef.current[speedSamplesRef.current.length - 1];

		const bytesDiff = last.bytes - first.bytes;
		const timeDiff = (last.time - first.time) / 1000;

		if (timeDiff <= 0) return;

		const mbPerSecond = (bytesDiff / timeDiff) / (1024 * 1024);

		setDownloadSpeed(mbPerSecond.toFixed(2));

		// Adaptive concurrency
		if (mbPerSecond > 5) MAX_CONCURRENT_REF.current = 8;
		else if (mbPerSecond > 2) MAX_CONCURRENT_REF.current = 5;
		else if (mbPerSecond > 1) MAX_CONCURRENT_REF.current = 3;
		else MAX_CONCURRENT_REF.current = 2;

		// ETA
		const remainingBytes = Math.max(0, totalBytes - receivedBytes);
		const secondsLeft = remainingBytes / (mbPerSecond * 1024 * 1024);
		setDownloadEta(formatEta(secondsLeft));

		// Slow warning
		if (mbPerSecond < 0.25) {
			toast({
				title: "Slow connection detected",
				description: `Speed: ${mbPerSecond.toFixed(2)} MB/s`,
				variant: "warning",
			});
		}
	};
	const downloadInChunk = useCallback(async () => {
		if (!share) {
			toast({
				title: "Error",
				description: "File is not found!",
				variant: "destructive",
			});
			return;
		}
		if (!share.fileUrl) {
			toast({
				title: "Error",
				description: "File URL not found!",
				variant: "destructive",
			});
			return;
		}
		if (unlockTime && unlockCountdown !== 'Unlocked!') {
			toast({
				title: "Error",
				description: "File is Locked!",
				variant: "destructive",
			});
			return;
		}

		

		

		const fileId = downloadingFile.fileId;
		const fileName = share.filename;

		let authoritativeTotalChunks = null;
		let authoritativeChunkSize = null;
		let authoritativeSize = null;
		downloadStartTimeRef.current = performance.now();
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
				toast({
					title: "Warning",
					description: "Failed to fetch file metadata.",
					variant: "destructive",
				});
			}
		} catch (e) {
			logger.error('Metadata fetch error: ', e);
			toast({
				title: "Warning",
				description: "Failed to fetch file metadata.",
				variant: "destructive",
			});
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

		const useStreaming = (share.size && share.size > 1e9);

		if (useStreaming) {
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
					checkDownloadSpeed(receivedBytes,totalSizeFromProgress);
				}

				await writer.close();
				toast({
					title: "Success",
					description: "Download complete!",
					variant: "success",
				});
				setAttemptForFeedback({
					_id: '',
					userId: user?._id || user?.id || '',
					shareIds: downloadingFile?.fileId ? [downloadingFile.fileId] : [],
				});
				setShowFeedback(true);
			} catch (err) {
				toast({
					title: "Error",
					description: `Download failed: ${err.message}`,
					variant: "destructive",
				});
				logger.error(`Streaming download failed: ${err.message}`);
				await writer.abort(err);
			} finally {
				setDownloadProgress(0);
				resetDownloadStats();
			}
		} else {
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
						toast({
							title: "Error",
							description: `Chunk ${index + 1} missing.`,
							variant: "destructive",
						});
						break;
					}

					chunkBuffers[index] = buffer;
					receivedBytes += buffer.byteLength;
					index++;

					const progress = totalSizeFromProgress > 0
						? Math.min(100, Math.round((receivedBytes / totalSizeFromProgress) * 100))
						: 0;
					setDownloadProgress(progress);
					checkDownloadSpeed(receivedBytes,totalSizeFromProgress);
				} catch (err) {
					failed = true;
					toast({
						title: "Error",
						description: `Download failed at chunk ${index + 1}.`,
						variant: "destructive",
					});
					logger.error(`Failed at chunk ${index}: ${err.message}`);
					resetDownloadStats();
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

				toast({
					title: "Success",
					description: "Download complete!",
					variant: "success",
				});
				setAttemptForFeedback({
					_id: '',
					userId: user?._id || user?.id || '',
					shareIds: downloadingFile?.fileId ? [downloadingFile.fileId] : [],
				});
				setShowFeedback(true);
			} catch (err) {
				logger.error('Failed merging chunks: ',err);
				toast({
					title: "Error",
					description: "Failed to assemble file",
					variant: "destructive",
				});
			} finally {
				setDownloadProgress(0);
				resetDownloadStats();
			}
		}
		try {
			const resp = await fetch(`${BASE_URL}/downloads/mark-complete/${fileId}`, { method: 'POST' });
			if (resp.ok) {
				const json = await resp.json();
				if (json.deleted) {
					toast({
						title: "Info",
						description: "File deleted after download",
						variant: "info",
					});
					setTimeout(() => navigate('/upload'), 1000);
				}
			}else{
				logger.warn('mark-complete failed status=' + resp.status);
				toast({
					title: "Warning",
					description: "Could not confirm download completion with server.",
					variant: "destructive",
				});
			}
		} catch (e) {
			logger.warn('mark-complete failed ' + e.message);
			toast({
				title: "Warning",
				description: "Could not confirm download completion with server.",
				variant: "destructive",
			});
		}finally{
			setDownloadProgress(0);
			resetDownloadStats();
		}
	}, [share, unlockTime, unlockCountdown, downloadingFile]);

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
		if (!requiredAccess || requestAccessLoading || otpSentAccess) return;
		await rawRequestAccess();
	}, [requiredAccess, requestAccessLoading, otpSentAccess, rawRequestAccess]);

	const verifyAccessOtp = useCallback(async () => {
		if (!accessOtp) {
			setAccessOtpError('Please enter the OTP');
			return;
		}
		setAccessOtpError('');
		const expectedOtp = serverOtp || otp;
		if(accessOtp !== expectedOtp){
			setAccessOtpError('Invalid OTP');
			return;
		}
		setIsAccessVerified(true);
		setRequiredAccess(false);
		setOtp('');
		resetAccessState();
		toast({
			title: "Success",
			description: "Access granted",
			variant: "success",
		});
	}, [accessOtp, otp, serverOtp, toast, resetAccessState]);

	const closeFeedback = () => {
		setShowFeedback(false);
		setAttemptForFeedback(null);
	};

	const openFeedback = () => {
		setAttemptForFeedback({
			_id: '',
			userId: user?._id || user?.id || '',
			shareIds: downloadingFile?.fileId ? [downloadingFile.fileId] : [],
		});
		setShowFeedback(true);
	};

	const bgStyle = useMemo(() => {
		if (preset) {
			const root = document.documentElement;
			const hasBrandImage = getComputedStyle(root).getPropertyValue('--brand-background-image').trim() !== 'none';
			if (hasBrandImage) {
				return {
					color: 'var(--brand-text)',
					backgroundImage: 'var(--brand-background-image)',
					backgroundSize: 'cover',
					backgroundPosition: 'center',
					backgroundRepeat: 'no-repeat',
					backgroundColor: 'var(--brand-primary)',
				};
			} else {
				return {
					color: 'var(--brand-text)',
					background: 'var(--brand-bg-gradient)',
					backgroundColor: 'var(--brand-primary)',
				};
			}
		}
		// Fallback to default logic if no preset
		const fallbackGradient = isDarkMode
			? 'linear-gradient(135deg, #0f172a, #1e293b)'
			: 'linear-gradient(to bottom right, #f8fafc, #ffffff)';
		return {
			color: 'var(--brand-text)',
			background: fallbackGradient,
		};
	}, [isDarkMode, preset]);
	return (
		<div className="min-h-screen flex items-center justify-center px-4" style={bgStyle}>
			<SEOManager
				pageType='download'
				title={`Download Your File – Openbeam`}
				description={`Securely download your files with Openbeam. No registration required.`}
				keywords={`file download, secure file transfer, Openbeam`}
				canonical={`${CLIENT_URL}/download/${downloadingFile?.fileId}`}
			/>
			<div className={`fixed bottom-0 left-0 w-full z-50 flex justify-center`}>
				<div className="w-full flex justify-center items-center py-3 px-2 sm:py-4 sm:px-0">
					<span className="text-base sm:text-xl font-bold text-primary-700 dark:text-primary-400 bg-primary-100 dark:bg-primary-900 rounded-lg px-3 sm:px-6 py-2 shadow w-full max-w-xs sm:max-w-md text-center">
						<Clock className="h-5 w-5 inline-block mr-2 align-middle" />
						{unlockTime && unlockCountdown !== 'Unlocked!' ? `Unlocks in ${unlockCountdown}` : expirationText}
					</span>
				</div>
			</div>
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
						<NotFoundSection navigate={navigate}/>
					) : (
					<div className="w-full max-w-screen-lg mx-auto px-2 sm:px-0">
						<PromoBanner />
						{isExpiredNow && downloadProgress > 0 && (
							<div className="mb-3 rounded-lg border border-amber-400 bg-amber-50 text-amber-900 px-3 py-2 text-xs sm:text-sm">
								<div className="font-semibold mb-1">
									This file has already expired
								</div>
								<div>
									You can finish this download, but after it completes the file will be deleted and no longer available.
								</div>
							</div>
						)}
						<div>
						<motion.div
							initial={{ opacity: 0, y: 10 }}
							animate={{ opacity: 1, y: 0 }}
							transition={{ duration: 0.4 }}
						>
							<DownloadCard
								downloadSpeed = {downloadSpeed}
								downloadEta={downloadEta}
								isUnlocked={isUnlocked}
								isPasswordCorrect={isPasswordCorrect}
								share={share}
								encrypted={share?.encrypted}
								unlockTime={unlockTime}
								unlockCountdown={unlockCountdown}
								password={password}
								setPassword={setPassword}
								passwordError={passwordError}
								unlockFiles={unlockFiles}
								requiredAccess={requiredAccess}
								isAccessVerified={isAccessVerified}
								otpSentAccess={otpSentAccess}
								requestAccess={requestAccess}
								requestAccessLoading={requestAccessLoading}
								accessOtp={accessOtp}
								setAccessOtp={setAccessOtp}
								verifyAccessOtp={verifyAccessOtp}
								accessOtpError={accessOtpError}
								otp={otp}
								formatHtmlWithImageResize={formatHtmlWithImageResize}
								downloadProgress={downloadProgress}
								downloadInChunk={downloadInChunk}
								expirationText={expirationText}
							/>
						</motion.div>
						<div className="mt-4">
							<div className="w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 shadow-sm p-4 flex flex-col gap-2">
								<div className="flex items-center gap-2">
									<Sparkles className="h-4 w-4 text-primary-500" />
									<div>
										<p className="text-sm font-medium text-slate-900 dark:text-slate-50">
											How was your download experience?
										</p>
										<p className="text-xs text-slate-500 dark:text-slate-400">
											Share quick feedback to help us improve OpenBeam.
										</p>
									</div>
								</div>
								<Button
									variant="primary"
									className="mt-2 w-full sm:w-auto"
									onClick={openFeedback}
									disabled={!downloadingFile}
								>
									Give Feedback
								</Button>
							</div>
						</div>
					</div>
				</div>
			)}
			{showFeedback && (
				<UploadFeedbackPopup
					open={showFeedback}
					onClose={closeFeedback}
					attempt={attemptForFeedback}
				/>
			)}
		</div>
	);
};

export default DownloadPage;



*/
