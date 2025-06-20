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
    Archive,
	Calendar,
	X,
	ChevronDown
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card, CardContent } from '../components/ui/Card';
import { formatBytes, formatElapsedTime } from '../utils/fileUtils';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { clearDownloadingFile, deleteUploads, fetchAllUploads, tryDownloadFile } from '../store-slice/upload-slice';
import { CHUNK_SIZE } from '../config';
import { ProgressBar } from '../components/ui/ProgressBar';
import { Popover } from '../components/ui/Popover';
import { useSearchParams } from 'react-router-dom';
const sortOptions = [
    { value: 'date', label: 'Upload Date' },
    { value: 'name', label: 'Name' },
    { value: 'size', label: 'File Size' },
    { value: 'downloads', label: 'Downloads' },
    { value: 'type', label: 'File Type' }
];

const fileTypeOptions = [
	{ value: '', label: 'All Types' },
	{ value: 'image/', label: 'Images' },
	{ value: 'video/', label: 'Videos' },
	{ value: 'audio/', label: 'Audio' },
	{ value: 'application/pdf', label: 'PDFs' },
	{ value: 'application/', label: 'Documents' }
];
export const MyFilesPage = () => {
	const{files,Pagination} = useSelector(state => state.uploads);
	const dispatch = useDispatch();
	const navigate = useNavigate();
	const [showFilters, setShowFilters] = useState(false);
	const {user,isLoading} = useAuth();
	const [viewMode, setViewMode] = useState('grid');
	const [searchQuery, setSearchQuery] = useState('');
	const [sortBy, setSortBy] = useState('date');
  	const [sortDirection, setSortDirection] = useState('desc');
	const [selectedFiles, setSelectedFiles] = useState(null);
	const[page,setPage] = useState(1);
	const[searchParams, setSearchParams] = useSearchParams();
    // const{downloadingFile} = useSelector(state => state.uploads);

	useEffect(()=>{
		if(!user && !isLoading){
			navigate('/login');
		}else{
			dispatch(fetchAllUploads());
		}

	},[dispatch])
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
	const nextPage = () => {
		setPage(page + 1);
		// refreshAllProducts({page:page + 1,limit:10,keyword:searchTerm});
	}
	const previousPage = () => {
		setPage(page - 1);
		// refreshAllProducts({page:page - 1,limit:10,keyword:searchTerm});
	}
	const handleToggleFilterParam = (key, value) => {
		const currentValue = searchParams.get(key);
		const newParams = new URLSearchParams(searchParams.toString());

		if (!value || value === 'all') {
			if (currentValue) {
				newParams.delete(key);
				setSearchParams(newParams);
			}
			return;
		}

		if (currentValue !== value) {
			newParams.set(key, value); // Encoded automatically
			setSearchParams(newParams);
		}
	};
	useEffect(() => {
		const newParams = new URLSearchParams(searchParams.toString());

		if (sortBy?.trim()) {
			newParams.set('sortBy', sortBy);
		} else {
			newParams.delete('sortBy');
		}

		if (sortDirection?.trim()) {
			newParams.set('sortDirection', sortDirection);
		} else {
			newParams.delete('sortDirection');
		}

		setSearchParams(newParams);
	}, [sortBy, sortDirection]);
	const handleFindKeywoard = (e) => {
        e.preventDefault();
        if(searchQuery.trim() !== ''){
            handleToggleFilterParam('keyword', searchQuery);
        }else{
			handleToggleFilterParam('keyword', '');
		}
    }
	useEffect(()=>{
		if(Pagination){
			setPage(Pagination.page);
		}
	},[Pagination,files])
	useEffect(()=>{
		refreshAllUploads();
	},[page,searchParams])
	const removeFile = async (fileId) => {
		await dispatch(deleteUploads(fileId));
		refreshAllUploads();
	};
	const refreshAllUploads = ()=>{
		dispatch(fetchAllUploads({page:page,limit:10}));
	}
	const hasActiveFilters = () => {
		const filterKeys = [
			// 'sortBy',
			// 'sortDirection',
			'dateRangeStart',
			'dateRangeEnd',
			'fileType',
			'sizeRangeMin',
			'sizeRangeMax',
			'keyword'
		];

		for (const key of filterKeys) {
			if (searchParams.get(key)) {
				return true;
			}
		}
		return false;
	};
	const getQueryParam = (key) => {
		return searchParams.get(key);
	};
	const clearAllFilters = () => {
		const newParams = new URLSearchParams(searchParams.toString());
		[
			'sortBy',
			'sortDirection',
			'dateRangeStart',
			'dateRangeEnd',
			'fileType',
			'sizeRangeMin',
			'sizeRangeMax',
			'keyword'
		].forEach((key) => newParams.delete(key));

		setSearchParams(newParams);
		setSearchQuery('');
	};
	

    /* useEffect(()=>{
        if(downloadingFile){
            downloadFileInChunks(downloadingFile);
        }
    },[downloadingFile]) */

	/* const downloadFileInChunks = async (share) => {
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
	}; */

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
						<div className="flex flex-col sm:flex-row sm:items-center gap-4">
							{/* Search Bar */}
							<form onSubmit={handleFindKeywoard} className="flex-1">
								<Input
									type="text"
									placeholder="Search files..."
									value={searchQuery}
									onChange={(e) => setSearchQuery(e.target.value)}
									leftIcon={<Search className="h-5 w-5" />}
									fullWidth
								/>
							</form>

							{/* Sort Dropdown */}
							<div className="relative">
								<select
									value={`${sortBy}-${sortDirection}`}
									onChange={(e) => {
										const [newSortBy, newDirection] = e.target.value.split('-');
										setSortBy(newSortBy);
										setSortDirection(newDirection);
									}}
									className="appearance-none bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md px-4 py-2 pr-8 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
								>
									{sortOptions.map(option => (
										<React.Fragment key={option.value}>
										<option value={`${option.value}-desc`}>{option.label} (Newest/Largest First)</option>
										<option value={`${option.value}-asc`}>{option.label} (Oldest/Smallest First)</option>
										</React.Fragment>
									))}
								</select>
								<ChevronDown className="absolute right-2 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
							</div>

							{/* View and Filter Buttons */}
							<div className="flex items-center gap-2">
								<Button
									variant={showFilters ? 'primary' : 'outline'}
									onClick={() => setShowFilters(!showFilters)}
									leftIcon={<Filter className="h-5 w-5" />}
								>
									Filters
									{hasActiveFilters() && (
										<span className="ml-1 bg-primary-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
										!
										</span>
									)}
								</Button>

								<div className="h-6 border-l border-gray-200 dark:border-gray-700" />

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

						{/* Filters Section */}
						{showFilters && (
							<motion.div
								initial={{ opacity: 0, height: 0 }}
								animate={{ opacity: 1, height: 'auto' }}
								exit={{ opacity: 0, height: 0 }}
								className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700"
							>
								<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
									{/* Date Range */}
									<div>
										<label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
											<Calendar className="h-4 w-4 inline mr-1" />
											Date Range
										</label>
										<div className="space-y-2">
											<Input
												type="date"
												value={getQueryParam('dateRangeStart')}
												onChange={(e) => handleToggleFilterParam('dateRangeStart', e.target.value)}
												placeholder="Start date"
											/>
											<Input
												type="date"
												value={getQueryParam('dateRangeEnd')}
												onChange={(e) => handleToggleFilterParam('dateRangeEnd', e.target.value)}
												placeholder="End date"
											/>
										</div>
									</div>

									{/* File Type */}
									<div>
										<label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
										File Type
										</label>
										<select
											value={getQueryParam('fileType')}
											onChange={(e) => handleToggleFilterParam('fileType', e.target.value)}
											className="w-full rounded-md border-gray-300 dark:border-gray-600 shadow-sm focus:border-primary-500 focus:ring-primary-500 dark:bg-gray-800 dark:text-white"
										>
											{fileTypeOptions.map(option => (
												<option key={option.value} value={option.value}>
												{option.label}
												</option>
											))}
										</select>
									</div>

									{/* Size Range */}
									<div>
										<label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
										Size Range (MB)
										</label>
										<div className="space-y-2">
										<Input
											type="number"
											value={getQueryParam('sizeRangeMin')}
											onChange={(e) => handleToggleFilterParam('sizeRangeMin', e.target.value)}
											placeholder="Min size"
											min="0"
										/>
										<Input
											type="number"
											value={getQueryParam('sizeRangeMax')}
											onChange={(e) => handleToggleFilterParam('sizeRangeMax', e.target.value)}
											placeholder="Max size"
											min="0"
										/>
										</div>
									</div>

									{/* Filter Actions */}
									<div className="flex flex-col justify-end space-y-2">
										<Button
											variant="outline"
											fullWidth
											onClick={clearAllFilters}
											disabled={!hasActiveFilters()}
											leftIcon={<X className="h-4 w-4" />}
										>
											Clear Filters
										</Button>
										<Button
											variant="outline"
											fullWidth
											onClick={() => setShowFilters(false)}
										>
											Hide Filters
										</Button>
									</div>
								</div>
							</motion.div>
						)}
					</CardContent>
				</Card>

				{viewMode === 'grid' ? (
					<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                        {files && files.length > 0 && files.map((file, index) => (
                            <GridFileCard
                                key={file._id}
                                index={index}
                                file={file}
                                onShare={(url) => navigate(url)}
                                OnDelete={removeFile}
                                getFileIcon={getFileIcon}
                                selectedFiles={selectedFiles}                            
                            />
                        ))}
					</div>
				) : (
					<Card>
						<div className="divide-y divide-gray-200 dark:divide-gray-700">
							{files && files.length > 0 && files.map((file, index) => (
								<RowFileCard
                                    key={file._id}
                                    index={index}
                                    file={file}
                                    onShare={(url) => navigate(url)}
                                    OnDelete={removeFile}
                                    getFileIcon={getFileIcon}
                                    selectedFiles={selectedFiles}
                                />
							))}
						</div>
					</Card>
				)}
			</div>
			
			<div className="flex justify-between items-center px-6 py-4 border-t">
				<div className="text-sm text-gray-500">
					Page {Pagination?.page || 1} of {Pagination?.totalPages || 1}
				</div>
				<div className="space-x-2">
					<button
						onClick={() => Pagination?.page > 1 && previousPage()}
						disabled={Pagination?.page === 1}
						className={`px-3 py-1 rounded-md border text-sm ${
							Pagination?.page === 1
								? 'text-gray-300 border-gray-200 cursor-not-allowed'
								: 'text-gray-700 border-gray-300 hover:bg-gray-100'
						}`}
					>
						Previous
					</button>
					<button
						onClick={() => Pagination?.page < Pagination?.totalPages && nextPage()}
						disabled={Pagination?.page === Pagination?.totalPages}
						className={`px-3 py-1 rounded-md border text-sm ${
							Pagination?.page === Pagination?.totalPages
								? 'text-gray-300 border-gray-200 cursor-not-allowed'
								: 'text-gray-700 border-gray-300 hover:bg-gray-100'
						}`}
					>
						Next
					</button>
				</div>
			</div>
		</div>
	);
};

const GridFileCard = ({file,index,onShare,OnDelete,getFileIcon,selectedFiles,downloadProgress,downloadingId})=>{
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
                                onClick={()=> {
                                    window.location.href = file?.shareUrl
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
                    // disabled={downloadProgress > 0}
                    onClick={() => window.location.href = file?.shareUrl}
                    variant="ghost"
                    size="sm"
                    leftIcon={<Download className="h-4 w-4" />}
                >
                    Download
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



// var a = transform;
// var b = a;
// var b ?