import { useState, useEffect, useCallback, useMemo, lazy, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Clock, Sparkles } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { tryDecryptFile, tryDownloadFile } from '../store-slice/upload-slice';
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
	console.log('[BrandConfig] Applying config:', cfg);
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
	const{
		location, 
		error: geoError
	} = useGeoLocation({
		enableHighAccuracy: true,
	});
    const { id } = useParams();
    const dispatch = useDispatch();
    const navigate = useNavigate();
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
		if (id) {
			dispatch(
				tryDownloadFile({
					id,
					options: location
				})
			);
		}
		logger.info("Geolocation error: ", geoError);
	}, [id]);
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
    }, [id, downloadingFile, dispatch,isBrowser]);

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

	const downloadStartTimeRef = useRef(0);
	const lastSpeedCheckAtRef = useRef(0);
	const SLOW_SPEED_THRESHOLD_MBPS = 0.25;
	const SPEED_CHECK_INTERVAL_MS = 10000;
	const downloadStartTime = performance.now();
	let lastSpeedCheckAt = downloadStartTime;

	const speedSamplesRef = useRef([]);
	const MAX_CONCURRENT_REF = useRef(3);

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


	const resetDownloadStats = () => {
		setDownloadProgress(0);
		setDownloadSpeed(0);
		setDownloadEta("");

		downloadStartTimeRef.current = 0;
		lastSpeedCheckAtRef.current = 0;
	};


	const downloadInChunk = useCallback(async () => {
		if (!share?.fileUrl) {
			toast({ title: "Error", description: "File not found!", variant: "destructive" });
			return;
		}

		if (unlockTime && unlockCountdown !== 'Unlocked!') {
			toast({ title: "Error", description: "File is Locked!", variant: "destructive" });
			return;
		}

		const fileId = downloadingFile.fileId;
		const fileName = share.filename;

		let totalChunks = 0;
		let totalSize = share.size || 0;

		try {
			const res = await fetch(`${BASE_URL}/downloads/chunk-metadata/${fileId}`);
			if (res.ok) {
				const meta = await res.json();
				totalChunks = meta.totalChunks;
				totalSize = meta.size;
			}
		} catch (e) {
			logger.error("Metadata fetch failed", e);
		}

		const useStreaming = totalSize > 1e9;

		let receivedBytes = 0;
		let nextIndex = 0;
		const active = new Set();

		downloadStartTimeRef.current = performance.now();

		// STREAM WRITER
		let writer;
		if (useStreaming) {
			const fileStream = streamSaver.createWriteStream(fileName);
			writer = fileStream.getWriter();
		}

		const fetchChunk = async (index) => {
			const res = await fetch(`${BASE_URL}/downloads/download-chunk/${fileId}/${index}`);
			if (res.status === 416) return { done: true };
			if (!res.ok) throw new Error(`Chunk ${index} failed`);
			return { buffer: await res.arrayBuffer() };
		};

		const handleChunk = async (index, buffer) => {
			if (useStreaming) {
				await writer.write(new Uint8Array(buffer));
			} else {
				chunkBuffers[index] = buffer;
			}

			receivedBytes += buffer.byteLength;

			const progress = totalSize
				? Math.min(100, Math.round((receivedBytes / totalSize) * 100))
				: 0;

			setDownloadProgress(progress);
			checkDownloadSpeed(receivedBytes, totalSize);
		};

		const startNext = async () => {
			if (nextIndex >= totalChunks) return;

			const index = nextIndex++;

			const p = fetchChunk(index)
				.then(({ buffer, done }) => {
					if (done || !buffer) return;
					return handleChunk(index, buffer);
				})
				.catch(err => {
					logger.error(`Chunk ${index} failed`, err);
				})
				.finally(() => {
					active.delete(p);
				});

			active.add(p);
		};

		// BUFFER MODE STORAGE
		const chunkBuffers = !useStreaming ? [] : null;

		try {
			// INITIAL FILL
			while (nextIndex < totalChunks && active.size < MAX_CONCURRENT_REF.current) {
				await startNext();
			}

			// MAIN LOOP
			while (active.size > 0) {
				await Promise.race(active);

				while (
					nextIndex < totalChunks &&
					active.size < MAX_CONCURRENT_REF.current
				) {
					await startNext();
				}
			}

			// FINALIZE
			if (useStreaming) {
				await writer.close();
			} else {
				const merged = new Uint8Array(
					chunkBuffers.reduce((sum, b) => sum + b.byteLength, 0)
				);

				let offset = 0;
				for (const b of chunkBuffers) {
					merged.set(new Uint8Array(b), offset);
					offset += b.byteLength;
				}

				const blob = new Blob([merged]);
				const link = document.createElement("a");
				link.href = URL.createObjectURL(blob);
				link.download = fileName;
				link.click();
			}

			toast({
				title: "Success",
				description: "Download complete!",
				variant: "success",
			});

		} catch (err) {
			logger.error("Download failed", err);
			toast({
				title: "Error",
				description: err.message,
				variant: "destructive",
			});

			if (writer) await writer.abort(err);
		} finally {
			setTimeout(resetDownloadStats, 3000);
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
		// If preset is present, use the CSS variables set by applyBrandConfig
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

    if (isLoading) {
		return <LoadingSpinner/>
	}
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
					<div className="w-full max-w-xl mx-auto px-2 sm:px-0">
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
