import { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Download, Shield, Clock, File, Image, FileText, Video, Music } from 'lucide-react';
import { incrementDownloadCount } from '../lib/fireStore';
import { decryptFile, formatBytes, formatElapsedTime } from '../utils/fileUtils';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { ProgressBar } from '../components/ui/ProgressBar';
import { useDispatch, useSelector } from 'react-redux';
import { tryDecryptFile, tryDownloadFile } from '../store-slice/upload-slice';
import { useToast } from '../contexts/ToastingContext';
import { BASE_URL } from '../config';


export const DownloadPage = () => {
	const { id } = useParams();
	const navigate = useNavigate();
	const [share, setShare] = useState(null);
	const [password, setPassword] = useState('');
	const [passwordError, setPasswordError] = useState('');
	const [isUnlocked, setIsUnlocked] = useState(false);
	const [downloadProgress, setDownloadProgress] = useState(0);
	const [expirationText, setExpirationText] = useState('');
	const [estimatedTime, setEstimatedTime] = useState(null);
    const [unlockTime, setUnlockTime] = useState(null);
    const [unlockCountdown, setUnlockCountdown] = useState('');
	const {isLoading, downloadingFile,error,message } = useSelector(state => state.uploads);
	const{createCheckToast} = useToast();
	const dispatch = useDispatch();
    // const fragmentParams = new URLSearchParams(window.location.hash.slice(1));
    // const encryptionKeyFromUrl = fragmentParams.get('key');
    console.log("Downloading File: ", id);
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
	useEffect(() => {
		if(downloadingFile){
            console.log("Downloading File: ", downloadingFile?.encrypted);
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
            console.log("Unlock Time: ", downloadingFile.unlockTime);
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
        await dispatch(tryDecryptFile({id,password}))
        dispatch(tryDownloadFile(id));
    };
    /* const downloadFileInChunks = async () => {
        if (!share || !share.fileUrl) {
            createCheckToast('error', 'File or URL not found!');
            return;
        }
        if (unlockTime && unlockCountdown !== 'Unlocked!') {
            createCheckToast('error', 'File is Locked!');
            return;
        }

        const CHUNK_SIZE = 2 * 1024 * 1024;
        const totalSize = share.size;
        const fileName = share.filename;

        let receivedLength = 0;
        const chunks = [];
        const startTime = performance.now();

        while (receivedLength < totalSize) {
            const end = Math.min(receivedLength + CHUNK_SIZE - 1, totalSize - 1);
            const response = await fetch(share.fileUrl, {
                headers: { Range: `bytes=${receivedLength}-${end}` },
            });

            if (!response.ok) {
                console.error('Chunk download failed:', response.statusText);
                return;
            }

            const chunk = await response.arrayBuffer();
            chunks.push(chunk);
            receivedLength += chunk.byteLength;

            const elapsedTime = (performance.now() - startTime) / 1000;
            const speed = receivedLength / elapsedTime;
            const remainingBytes = totalSize - receivedLength;
            const estimatedSeconds = remainingBytes / speed;

            setDownloadProgress(Math.round((receivedLength / totalSize) * 100));
            setEstimatedTime(formatElapsedTime(estimatedSeconds));
        }

        const fullEncryptedBuffer = concatenateChunks(chunks);

        let finalBlob;
        if (share.encrypted) {
            try {
                const decryptedBuffer = await decryptAES(fullEncryptedBuffer, encryptionKeyFromUrl);
                finalBlob = new Blob([decryptedBuffer], { type: 'application/octet-stream' });
            } catch (err) {
                createCheckToast('error', 'Decryption failed: Invalid key or corrupted data');
                return;
            }
        } else {
            finalBlob = new Blob([fullEncryptedBuffer], { type: 'application/octet-stream' });
        }

        const link = document.createElement('a');
        link.href = URL.createObjectURL(finalBlob);
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        incrementDownloadCount(share._id);
        setTimeout(() => {
            setDownloadProgress(0);
            setEstimatedTime(null);
        }, 1000);
	}; */
	const downloadFileInChunks = async () => {
		if (!share){
			createCheckToast('error','File is not found!');
			return;
		}
		if(!share.fileUrl){
			createCheckToast('error','File is Url Not found!');
			return;
		}
		if(unlockTime && unlockCountdown !== 'Unlocked!'){
			createCheckToast('error','File is Locked!');
			return;
		}

		const CHUNK_SIZE = 1024 * 1024 * 2; // 2MB
		const totalSize = share.size;
		const fileName = share.filename;

		let receivedLength = 0;
		const chunks = [];
		const startTime = performance.now();

		while (receivedLength < totalSize) {
			const end = Math.min(receivedLength + CHUNK_SIZE - 1, totalSize - 1);
			const response = await fetch(downloadingFile.fileUrl, {
				headers: {
					Range: `bytes=${receivedLength}-${end}`,
				},
			});

			if (!response.ok) {
				console.error('Failed chunk download:', response.statusText);
				return;
			}

			const chunk = await response.arrayBuffer();
			chunks.push(chunk);
			receivedLength += chunk.byteLength;

			// Calculate time & speed
			const elapsedTime = (performance.now() - startTime) / 1000; // seconds
			const speed = receivedLength / elapsedTime; // bytes/second
			const remainingBytes = totalSize - receivedLength;
			const estimatedSeconds = remainingBytes / speed;

			setDownloadProgress(Math.round((receivedLength / totalSize) * 100));

			setEstimatedTime(formatElapsedTime(estimatedSeconds));
		}

		// Wait briefly to allow final progress update to render
		setTimeout(() => {
			const blob = new Blob(chunks, { type: 'application/octet-stream' });
			const link = document.createElement('a');
			link.href = URL.createObjectURL(blob);
			link.download = fileName;
			document.body.appendChild(link);
			link.click();
			document.body.removeChild(link);

			incrementDownloadCount(share.id);

			// Reset after delay
			setTimeout(() => {
				setDownloadProgress(0);
				setEstimatedTime(null);
			}, 1000);
		}, 300);
	};
    const downloadInChunk = async()=>{
        if (!share) {
            createCheckToast('error', 'File is not found!');
            return;
        }
        if (!share.fileUrl) {
            createCheckToast('error', 'File URL not found!');
            return;
        }
        if (unlockTime && unlockCountdown !== 'Unlocked!') {
            createCheckToast('error', 'File is Locked!');
            return;
        }

        const CHUNK_SIZE = 1024 * 1024; // 1MB
        const totalSize = share.size; // Ensure this is the full file size in bytes
        const totalChunks = Math.ceil(totalSize / CHUNK_SIZE);
        const chunks = [];
        const fileId = downloadingFile.fileId;
        const fileName = share.filename;

        let receivedBytes = 0;

        for (let index = 0; index < totalChunks; index++) {
            const response = await fetch(`${BASE_URL}/upload/download-chunk/${fileId}/${index}`);
            if (!response.ok) {
                console.error(`Failed to fetch chunk ${index}`);
                createCheckToast('error', `Failed to download chunk ${index + 1}`);
                return;
            }

            const chunk = await response.arrayBuffer();
            chunks.push(chunk);
            receivedBytes += chunk.byteLength;

            // ✅ Update download progress
            const progress = Math.round((receivedBytes / totalSize) * 100);
            setDownloadProgress(progress); // You must have this in your component state
        }

        const blob = new Blob(chunks, { type: 'application/octet-stream' });

        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(link.href);

        // Optional reset
        setTimeout(() => {
            setDownloadProgress(0);
        }, 1000);
    }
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
	// Updated design with cleaner components and spacing
	return (
		<div className="bg-gradient-to-br from-gray-50 to-white dark:from-gray-900 dark:to-gray-800 min-h-screen flex items-center justify-center px-4">
			{isLoading ? (
				<div className="text-center">
					<div className="animate-spin rounded-full h-14 w-14 border-t-4 border-primary-600 border-opacity-70 mx-auto mb-4" />
					<p className="text-gray-700 dark:text-gray-300">Loading your files...</p>
				</div>
			) : !share ? (
				<div className="text-center max-w-md">
					<img src="/not-found-illustration.svg" alt="Not Found" className="w-48 mx-auto mb-6" />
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
