import { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Clock } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { tryDecryptFile, tryDownloadFile } from '../store-slice/upload-slice';
import { BASE_URL, CLIENT_URL } from '../config';
import logger from '../utils/logger.utils';

import LoadingSpinner from '../components/overlays/LoadingSpinner';
import streamSaver from "streamsaver";
import SEOManager from '../hooks/SEOManager';
import { fetchBrandingPreset } from '../store-slice/branding-slice';
import NetworkStatusPopup from '../components/ui/NetworkStatusPopup';
import { useExpirationCountdown } from '../hooks/useExpirationCountdown';
import { useTheme } from '../contexts/ThemeContext';
import DownloadCard from '../components/download/DownloadCard';
import NotFoundSection from '../components/download/NotFoundSection';
import PromoBanner from '../components/download/PromoBanner';
import { isBrowser } from '../utils/browser';
import { useToast } from '../hooks/use-toast';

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
				toast({
					title: "Warning",
					description: "Failed to fetch file metadata.",
					variant: "destructive",
				});
			}
		} catch (e) {
			logger.error('Metadata fetch error: ' + e.message);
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
				}

				await writer.close();
				toast({
					title: "Success",
					description: "Download complete!",
					variant: "success",
				});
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
				} catch (err) {
					failed = true;
					toast({
						title: "Error",
						description: `Download failed at chunk ${index + 1}.`,
						variant: "destructive",
					});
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

				toast({
					title: "Success",
					description: "Download complete!",
					variant: "success",
				});
			} catch (err) {
				toast({
					title: "Error",
					description: "Failed to assemble file",
					variant: "destructive",
				});
				logger.error('Failed merging chunks: ' + err.message);
			} finally {
				setDownloadProgress(0);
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
					toast({
						title: "Success",
						description: "Request access Sent",
						variant: "success",
					});
				}
			}
		} catch (error) {
			toast({
				title: "Error",
				description: "Failed to request access",
				variant: "destructive",
			});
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
		toast({
			title: "Success",
			description: "Access granted",
			variant: "success",
		});
	}, [accessOtp, otp, toast]);

	// Compute background style based on brand image presence and theme
	const bgStyle = useMemo(() => {
       const root = document.documentElement;
       const hasBrandImage = getComputedStyle(root).getPropertyValue('--brand-background-image').trim() !== 'none';
       const fallbackGradient = isDarkMode
           ? 'linear-gradient(135deg, #0f172a, #1e293b)'
           : 'linear-gradient(to bottom right, #f8fafc, #ffffff)';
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
				<NotFoundSection navigate={navigate}/>
			) : (
				<div className="w-full max-w-xl mx-auto px-2 sm:px-0">
					<PromoBanner />
					<motion.div
						initial={{ opacity: 0, y: 10 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.4 }}
					>
						<DownloadCard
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
				</div>
			)}
		</div>
	);

};

export default DownloadPage;
