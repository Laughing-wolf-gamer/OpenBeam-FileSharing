import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { 
    FileUp, 
    Search, 
    Filter, 
    Grid, 
    List, 
    Download, 
    Share2, 
    Trash2, 
    File as FileIcon,
    Image,
    FileText,
    Video,
    Music,
    Archive
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card, CardContent } from '../components/ui/Card';
import { formatBytes, formatElapsedTime } from '../utils/fileUtils';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { clearDownloadingFile, deleteUploads, fetchAllUploads, tryDownloadFile } from '../store-slice/upload-slice';
import axios from 'axios';
import { BASE_URL, CHUNK_SIZE } from '../config';
import { ProgressBar } from '../components/ui/ProgressBar';
import { Popover } from '../components/ui/Popover';

export const MyFilesPage = () => {
	const{files} = useSelector(state => state.uploads);
	const dispatch = useDispatch();
	const {user,isLoading} = useAuth();
	const [viewMode, setViewMode] = useState('grid');
	const [searchQuery, setSearchQuery] = useState('');
	const [selectedFiles, setSelectedFiles] = useState(null);
	const[filteredFiles,setFilteredFiles] = useState([]);
	const navigate = useNavigate();
	const [downloadProgress, setDownloadProgress] = useState(0);
	const [estimatedTime, setEstimatedTime] = useState(null);
	const[downloadingId,setDownloadingId] = useState(null);
    const{downloadingFile} = useSelector(state => state.uploads);

	useEffect(()=>{
		if(!user && !isLoading){
			navigate('/login');
		}else{
			dispatch(fetchAllUploads());
		}

	},[dispatch])
	useEffect(()=>{
		if(files){
			setFilteredFiles(files.filter(file =>
				file.filename.toLowerCase().includes(searchQuery.toLowerCase())
			));
		}
	},[files,searchQuery])
	console.log("files: ",files);

	const getFileIcon = (type, filename = '') => {
		if (type.startsWith('image/')) return Image;
		if (type.startsWith('video/')) return Video;
		if (type.startsWith('audio/')) return Music;
		if (type === 'application/pdf') return FileText;

		// Check for ZIP or compressed files by MIME or extension
		if (
			type === 'application/zip' || 
			type === 'application/x-zip-compressed' || 
			filename.endsWith('.zip') || 
			filename.endsWith('.rar') || 
			filename.endsWith('.7z')
		) {
			return Archive; // Replace with an appropriate icon like `Archive`
		}

		return FileIcon;
	};


	/* const toggleFileSelection = (fileId) => {
		if(selectedFiles){
			setSelectedFiles(null);
		}else{
			setSelectedFiles(fileId);
		}
	}; */
	const removeFile = async (fileId) => {
		await dispatch(deleteUploads(fileId));
		dispatch(fetchAllUploads());
	};
	const fetchDownloadingUrlData = async(id)=>{
        dispatch(tryDownloadFile(id))
	}
    console.log("Downloading File: ",downloadingFile);
    useEffect(()=>{
        if(downloadingFile){
            downloadFileInChunks(downloadingFile);
        }
    },[downloadingFile])

	const downloadFileInChunks = async (share) => {
		if(share === null) return;
		// const share = await fetchDownloadingUrlData(id)
		if (!share || !share.fileUrl) return;

		// const CHUNK_SIZE = 1024 * 1024 * 2; // 2MB
		const totalSize = share.size;
		const fileName = share.filename;

		let receivedLength = 0;
		const chunks = [];
		const startTime = performance.now();

		while (receivedLength < totalSize) {
			const end = Math.min(receivedLength + CHUNK_SIZE - 1, totalSize - 1);
			const response = await fetch(share.fileUrl, {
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

			// incrementDownloadCount(share.id);

			// Reset after delay
			setTimeout(() => {
				setDownloadProgress(0);
				setEstimatedTime(null);
                dispatch(clearDownloadingFile())
			}, 1000);
		}, 300);
	};

	return (
		<div className='bg-gray-50 dark:bg-gray-900 min-h-screen'>
			<div className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				<div className="md:flex md:items-center md:justify-between mb-8">
					<div>
						<h1 className="text-3xl font-bold text-gray-900 dark:text-white">My Files</h1>
						<p className="mt-1 text-lg text-gray-600 dark:text-gray-400">
							Manage and organize your uploaded files
						</p>
					</div>
					<div className="mt-4 md:mt-0">
						<Button
							leftIcon={<FileUp className="h-5 w-5" />}
							onClick={() => window.location.href = '/upload'}
						>
							Upload New Files
						</Button>
					</div>
				</div>

				<Card className="mb-8">
					<CardContent className="p-6">
						<div className="flex flex-col sm:flex-row gap-4">
							<div className="flex-1">
								<Input
									type="text"
									placeholder="Search files..."
									value={searchQuery}
									onChange={(e) => setSearchQuery(e.target.value)}
									leftIcon={<Search className="h-5 w-5" />}
									fullWidth
								/>
							</div>
							<div className="flex gap-2">
								<Button variant="outline" leftIcon={<Filter className="h-5 w-5" />}>
									Filter
								</Button>
							<div className="border-l border-gray-200 dark:border-gray-700" />
								<Button
									variant={viewMode === 'grid' ? 'primary' : 'outline'}
									onClick={() => setViewMode('grid')}
								>
									<Grid className="h-5 w-5" />
								</Button>
								<Button
									variant={viewMode === 'list' ? 'primary' : 'outline'}
									onClick={() => setViewMode('list')}
								>
									<List className="h-5 w-5" />
								</Button>
							</div>
						</div>
					</CardContent>
				</Card>

				{viewMode === 'grid' ? (
					<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                        {filteredFiles && filteredFiles.length > 0 && filteredFiles.map((file, index) => (
                            <GridFileCard
                                key={file._id}
                                index={index}
                                file={file}
                                onShare={(url) => navigate(url)}
                                OnDelete={removeFile}
                                getFileIcon={getFileIcon}
                                selectedFiles={selectedFiles}
                                setDownloadingId={setDownloadingId}
                                downloadFileInChunks={()=> fetchDownloadingUrlData(file?.fileId)}
                            
                            />
                        ))}
					</div>
				) : (
					<Card>
						<div className="divide-y divide-gray-200 dark:divide-gray-700">
							{filteredFiles && filteredFiles.length > 0 && filteredFiles.map((file, index) => (
								<RowFileCard
                                    key={file._id}
                                    index={index}
                                    file={file}
                                    onShare={(url) => navigate(url)}
                                    OnDelete={removeFile}
                                    getFileIcon={getFileIcon}
                                    setDownloadingId={setDownloadingId}
                                    selectedFiles={selectedFiles}
                                    downloadFileInChunks={downloadFileInChunks}
                                />
							))}
						</div>
					</Card>
				)}
			</div>
		</div>
	);
};

const GridFileCard = ({file,index,onShare,OnDelete,getFileIcon,selectedFiles,downloadProgress,downloadingId,setDownloadingId,downloadFileInChunks})=>{
    const [isUnlocked, setIsUnlocked] = useState(false);
    const [expirationText, setExpirationText] = useState('');
	const [estimatedTime, setEstimatedTime] = useState(null);
    const [unlockTime, setUnlockTime] = useState(null);
    const [unlockCountdown, setUnlockCountdown] = useState('');
    useEffect(() => {
        if (file?.isLocked && file?.unlockTime) {
            console.log("Unlock Time: ", file.unlockTime);
            const unlockDate = new Date(file.unlockTime);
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
    }, [file]);

    useEffect(() => {
		if (!file?.expiresAt) return;

		const updateCountdown = () => {
			const now = new Date();
			const expiry = new Date(file.expiresAt);
			const diffMs = expiry - now;

			if (diffMs <= 0) {
				setExpirationText("");
				return;
			}

			const totalSeconds = Math.floor(diffMs / 1000);
			const days = Math.floor(totalSeconds / (60 * 60 * 24));
			const hours = Math.floor((totalSeconds % (60 * 60 * 24)) / (60 * 60));
			const minutes = Math.floor((totalSeconds % (60 * 60)) / 60);
			const seconds = totalSeconds % 60;

			let text = "Expires in ";
			if (days > 0) text += `${days} d${days > 1 ? 's' : ''} `;
			if (hours > 0 || days > 0) text += `${hours} h${hours !== 1 ? 's' : ''} `;
			if (minutes > 0 || hours > 0 || days > 0) text += `${minutes} m${minutes !== 1 ? 's' : ''} `;
			text += `${seconds} s${seconds !== 1 ? 's' : ''}`;

			setExpirationText(text.trim());
		};

		updateCountdown(); // Run immediately on mount
		const interval = setInterval(updateCountdown, 1000);

		return () => clearInterval(interval);
	}, [file?.expiresAt]);
    return(
        <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.2, delay: index * 0.05 }}
        >
            <Card className={`cursor-pointer transition-shadow hover:shadow-lg ${
                selectedFiles === file?._id ? 'ring-2 ring-primary-500' : ''
            }`}>
                <div
                    className="relative aspect-square"
                    // onClick={() => toggleFileSelection(file._id)}
                >
                {file?.thumbnail ? (
                    <img
                        src={file?.thumbnail}
                        alt={file?.filename}
                        className="w-full h-full object-cover rounded-t-lg"
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gray-100 dark:bg-gray-800 rounded-t-lg">
                        {React.createElement(getFileIcon(file.filename.split('.').pop() || 'application/zip'), {
                            className: "h-16 w-16 text-gray-400"
                        })}
                    </div>
                )}
                </div>
                <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                                {file.filename}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                {formatBytes(file?.size)}
                            </p>

                            {/* 🔐 Show Unlock Countdown if Locked */}
                            {file?.isLocked && !isUnlocked && (
                                <p className="mt-1 text-xs text-yellow-600 dark:text-yellow-400">
                                    🔒 Unlocks in: {unlockCountdown}
                                </p>
                            )}

                            {/* 🕒 Show Expiration Countdown */}
                            {expirationText && (
                                <p className="mt-1 text-xs text-gray-600 dark:text-white">
                                    ⏳ {expirationText}
                                </p>
                            )}
                        </div>

                        <Popover>
                            <Button
                                disabled={downloadProgress > 0}
                                onClick={() => {
                                    setDownloadingId(file?.fileId);
                                    downloadFileInChunks(file?.fileId);
                                }}
                                variant="ghost"
                                size="sm"
                                leftIcon={<Download className="h-4 w-4" />}
                            >
                                {
                                    downloadProgress > 0 && downloadingId === file?.fileId
                                        ? <ProgressBar value={downloadProgress} />
                                        : <span>Download</span>
                                }
                            </Button>
                            <Button
                                onClick={() => onShare(`/share/${file?.fileId}`)}
                                variant="ghost"
                                size="sm"
                                leftIcon={<Share2 className="h-4 w-4" />}
                            >
                                Share
                            </Button>
                            <Button
                                onClick={() => OnDelete(file?._id)}
                                variant="outline"
                                size="sm"
                                leftIcon={<Trash2 className="h-4 w-4" />}
                                className="text-error-600 hover:text-error-700"
                            >
                                Delete
                            </Button>
                        </Popover>
                    </div>
                </CardContent>

            </Card>
        </motion.div>
    )
}

const RowFileCard = ({file,index,onShare,OnDelete,getFileIcon,selectedFiles,downloadProgress,downloadingId,setDownloadingId,downloadFileInChunks})=>{
    const [isUnlocked, setIsUnlocked] = useState(false);
    const [expirationText, setExpirationText] = useState('');
    const [unlockTime, setUnlockTime] = useState(null);
    const [unlockCountdown, setUnlockCountdown] = useState('');

    useEffect(() => {
        if (file?.isLocked && file?.unlockTime) {
            console.log("Unlock Time: ", file.unlockTime);
            const unlockDate = new Date(file.unlockTime);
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
    }, [file]);

    useEffect(() => {
		if (!file?.expiresAt) return;

		const updateCountdown = () => {
			const now = new Date();
			const expiry = new Date(file.expiresAt);
			const diffMs = expiry - now;

			if (diffMs <= 0) {
				setExpirationText("");
				return;
			}

			const totalSeconds = Math.floor(diffMs / 1000);
			const days = Math.floor(totalSeconds / (60 * 60 * 24));
			const hours = Math.floor((totalSeconds % (60 * 60 * 24)) / (60 * 60));
			const minutes = Math.floor((totalSeconds % (60 * 60)) / 60);
			const seconds = totalSeconds % 60;

			let text = "Expires in ";
			if (days > 0) text += `${days} d${days > 1 ? 's' : ''} `;
			if (hours > 0 || days > 0) text += `${hours} h${hours !== 1 ? 's' : ''} `;
			if (minutes > 0 || hours > 0 || days > 0) text += `${minutes} m${minutes !== 1 ? 's' : ''} `;
			text += `${seconds} s${seconds !== 1 ? 's' : ''}`;

			setExpirationText(text.trim());
		};

		updateCountdown(); // Run immediately on mount
		const interval = setInterval(updateCountdown, 1000);

		return () => clearInterval(interval);
	}, [file?.expiresAt]);

    return (
        <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.2, delay: index * 0.05 }}
            className={`p-4 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer ${
                selectedFiles === file?._id ? 'bg-primary-50 dark:bg-primary-900/20' : ''
            }`}
        >
            {/* File Thumbnail/Icon */}
            <div className="flex-shrink-0 h-10 w-10 self-start sm:self-center">
                {file.thumbnail ? (
                    <img
                        src={file?.thumbnail}
                        alt={file?.filename}
                        className="h-10 w-10 rounded object-cover"
                    />
                ) : (
                    <div className="h-10 w-10 rounded bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                        {React.createElement(getFileIcon('application/zip'), {
                            className: "h-5 w-5 text-gray-400"
                        })}
                    </div>
                )}
            </div>

            {/* File Info + Timers */}
            <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                    {file?.filename}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                    {formatBytes(file.size)} • Uploaded {new Date(file.uploadedAt).toLocaleDateString()}
                </p>

                {/* 🔐 Unlock countdown */}
                {file?.isLocked && !isUnlocked && unlockCountdown && (
                    <p className="text-xs text-yellow-600 dark:text-yellow-400 mt-0.5">
                        🔒 Unlocks in: {unlockCountdown}
                    </p>
                )}

                {/* ⏳ Expiration countdown */}
                {expirationText && (
                    <p className="text-xs text-gray-400 dark:text-gray-400 mt-0.5">
                        ⏳ {expirationText}
                    </p>
                )}
            </div>

            {/* Actions */}
            <div className="flex flex-wrap sm:flex-nowrap gap-2 mt-2 sm:mt-0">
                <Button
                    disabled={downloadProgress > 0}
                    onClick={() => (setDownloadingId(file?.fileId), downloadFileInChunks(file?.fileId))}
                    variant="ghost"
                    size="sm"
                    leftIcon={<Download className="h-4 w-4" />}
                >
                    {downloadProgress > 0 ? <ProgressBar value={downloadProgress} /> : <span>Download</span>}
                </Button>
                <Button
                    onClick={() => onShare(`/share/${file?.fileId}`)}
                    variant="ghost"
                    size="sm"
                    leftIcon={<Share2 className="h-4 w-4" />}
                >
                    Share
                </Button>
                <Button
                    onClick={() => OnDelete(file?._id)}
                    variant="outline"
                    size="sm"
                    leftIcon={<Trash2 className="h-4 w-4" />}
                    className="text-error-600 hover:text-error-700"
                >
                    Delete
                </Button>
            </div>
        </motion.div>

    )
}
