import React, { Fragment, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { 
    FileUp, 
    Search, 
    Filter, 
    Grid, 
    List, 
    Download, 
    Share2, 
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
import { formatBytes } from '../utils/fileUtils';
import { useDispatch, useSelector } from 'react-redux';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { deleteBulk, deleteUploads, fetchAllUploads, mergeFileToZip } from '../store-slice/upload-slice';
import { CLIENT_URL, fileTypeOptions, sortOptions } from '../config';
import { ProgressBar } from '../components/ui/ProgressBar';
import { useSearchParams } from 'react-router-dom';
import logger from '../utils/logger.utils';
import { LazyLoadImage } from 'react-lazy-load-image-component';
import 'react-lazy-load-image-component/src/effects/blur.css';
import SEOManager from '../hooks/SEOManager';
import { ZipFilesModal } from '../components/ZipFilesModal';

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
	const [selectedFiles, setSelectedFiles] = useState([]);
	const [page,setPage] = useState(1);
	const[searchParams, setSearchParams] = useSearchParams();
	const [showZipModal, setShowZipModal] = useState(false);

	const toggleFileSelection = (id) => {
        setSelectedFiles(prev => {
            if (prev.includes(id)) return prev.filter(x => x !== id);
            return [...prev, id];
        });
    };
    const clearSelection = () => setSelectedFiles([]);
    const selectAllOnPage = () => {
        if (files?.length) setSelectedFiles(files.map(f => f.fileId));
    };
    const bulkDelete = async () => {
        if (!selectedFiles.length) return;
        clearSelection();
		logger.log("Selected IDs for bulk delete:", selectedFiles);
		try {
			if(selectedFiles.length === 1){
				await dispatch(deleteUploads(selectedFiles[0])).unwrap();
			}else{
				await dispatch(deleteBulk(selectedFiles)).unwrap();
			}
		} catch {
			logger.error("Error occurred while deleting files");
		} finally {
			refreshAllUploads();
		}
    }

	const location = useLocation();
	useEffect(()=>{
		if(!user && !isLoading){
			navigate('/login',{ state: { from: location } });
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
	}
	const previousPage = () => {
		setPage(page - 1);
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
	const handleZipFiles = async (options) => {
        try {
			logger.log("Zipping files:", selectedFiles,options);
            await dispatch(mergeFileToZip({
                fileIds: selectedFiles,
                ...options
            })).unwrap();
            // setShowZipModal(false);
            // clearSelection();
            // refreshAllUploads();
        } catch (err) {
            logger.error("Failed to zip files", err);
        }
    };
	return (
		<div className='bg-gray-50 dark:bg-gray-900 min-h-screen'>
			<SEOManager
				title={"My Files - Openbeam"}
				description={
					"Manage and organize your uploaded files on Openbeam."
				}
				keywords={
					"my files, file management, Openbeam, secure file sharing, online collaboration, cloud storage, file organization, file access, file retrieval, file sharing"
				}
				canonical={`${CLIENT_URL}/files`}
			/>
			<div className="py-12 max-w-7xl mx-auto px-4 min-h-full sm:px-6 lg:px-8">
				<div className="md:flex md:items-center md:justify-between mb-8">
					<div>
						<h1 className="text-3xl font-bold text-gray-900 dark:text-white">Your Recent Uploads</h1>
						<h4 className="mt-1 text-lg text-gray-600 dark:text-gray-400">
							Manage and organize your uploaded files
						</h4>
					</div>
					<div className="mt-4 md:mt-0 flex items-center gap-3">
						{
							selectedFiles.length > 0 && (
								<div className="flex items-center gap-2 bg-primary-50 dark:bg-primary-900/30 px-3 py-2 rounded-md text-sm">
									<span className="font-medium text-primary-700 dark:text-primary-300">
										{selectedFiles.length} selected
									</span>
									<button
										onClick={bulkDelete}
										className="px-2 py-1 rounded bg-error-600 text-white text-xs hover:bg-error-700"
									>
										Delete
									</button>
									<button
										onClick={selectAllOnPage}
										className="px-2 py-1 rounded bg-gray-200 dark:bg-gray-700 text-xs hover:bg-gray-300 dark:hover:bg-gray-600"
									>
										Select All
									</button>
									<button
										onClick={clearSelection}
										className="px-2 py-1 rounded bg-gray-200 dark:bg-gray-700 text-xs hover:bg-gray-300 dark:hover:bg-gray-600"
									>
										Clear
									</button>
									<button
										onClick={() => setShowZipModal(true)}
										className="px-2 py-1 rounded bg-indigo-600 text-white text-xs hover:bg-indigo-700"
									>
										Zip Selected
									</button>
								</div>
							)
						}
						<Button
							leftIcon={<FileUp className="h-5 w-5" />}
							onClick={() => navigate('/upload')}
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
							<div className="relative inline-block w-full max-w-xs">
								<select
									value={`${sortBy}-${sortDirection}`}
									onChange={(e) => {
										const [newSortBy, newDirection] = e.target.value.split('-');
										setSortBy(newSortBy);
										setSortDirection(newDirection);
									}}
									className="appearance-none w-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 dark:text-gray-50 rounded-md px-4 py-2 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
								>
									{sortOptions.map((option, index) => (
										<Fragment key={index}>
											<option value={`${option.value}-desc`}>{option.label} (Newest/Largest First)</option>
											<option value={`${option.value}-asc`}>{option.label} (Oldest/Smallest First)</option>
										</Fragment>
									))}
								</select>
								<ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 transform text-gray-400 pointer-events-none h-4 w-4" />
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
											{fileTypeOptions.map((option,index) => (
												<option key={index} value={option.value}>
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

				{files && files.length > 0 ? (
					viewMode === 'grid' ? (
						<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
							{files.map((file, index) => (
								<GridFileCard
									key={file._id}
									index={index}
									file={file}
									onShare={(url) => navigate(url)}
									OnDelete={removeFile}
									getFileIcon={getFileIcon}
									selectedFiles={selectedFiles}
									toggleFileSelection={toggleFileSelection}
								/>
							))}
						</div>
					) : (
						<Card>
							<div className="divide-y divide-gray-200 dark:divide-gray-700">
								{files.map((file, index) => (
									<RowFileCard
										key={file._id}
										index={index}
										file={file}
										onShare={(url) => navigate(url)}
										OnDelete={removeFile}
										getFileIcon={getFileIcon}
										selectedFiles={selectedFiles}
										toggleFileSelection={toggleFileSelection}
									/>
								))}
							</div>
						</Card>
					)
				) : (
					<div className="text-center py-20">
						<div className="text-gray-400 dark:text-gray-500 mb-4">
							{/* Add your icon here if desired */}
							<svg
								className="mx-auto h-12 w-12"
								fill="none"
								stroke="currentColor"
								viewBox="0 0 24 24"
							>
								<path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1M4 12l1.41-1.41a2 2 0 012.83 0L12 14l3.76-3.76a2 2 0 012.83 0L20 12M4 8h16" />
							</svg>
						</div>
						<h2 className="text-xl font-semibold text-gray-900 dark:text-white">No files found</h2>
						<p className="mt-2 text-gray-600 dark:text-gray-400">
							You haven’t uploaded any files yet, or your search/filter returned no results.
						</p>
						<Button
							className="mt-6"
							leftIcon={<FileUp className="h-5 w-5" />}
							onClick={() => navigate('/upload')}
						>
							Upload Your First File
						</Button>
					</div>
				)}
				{Pagination && Pagination.totalPages > 1 && <div className="flex justify-between items-center px-6 py-4 border-t">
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
				}
			</div>
			{
				showZipModal && selectedFiles.length > 1 && (
					<ZipFilesModal
						open={showZipModal}
						onClose={() => setShowZipModal(false)}
						onSubmit={handleZipFiles}
					/>
				)
			}
		</div>
	);
};

const GridFileCard = ({file,index,onShare,getFileIcon,selectedFiles,downloadProgress,downloadingId,toggleFileSelection})=>{
    const [isUnlocked, setIsUnlocked] = useState(false);
    const [expirationText, setExpirationText] = useState('');
    const [unlockTime, setUnlockTime] = useState(null);
    const [unlockCountdown, setUnlockCountdown] = useState('');
    useEffect(() => {
        if (file?.isLocked && file?.unlockTime) {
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
    const isSelected = selectedFiles.includes(file.fileId);
    return(
        <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.2, delay: index * 0.05 }}
        >
            <Card
                className={`relative cursor-pointer transition-shadow hover:shadow-lg ${
                    isSelected ? 'ring-2 ring-primary-500 ring-offset-2' : ''
                }`}
                onClick={(e) => {
                    if ((e.target.closest('button') || e.target.closest('[data-no-select]'))) return;
                    toggleFileSelection(file.fileId);
                }}
            >
                <div className="absolute top-2 left-2 z-10">
                    <input
                        type="checkbox"
                        onChange={()=>toggleFileSelection(file.fileId)}
                        checked={isSelected}
                        className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                        onClick={(e)=>e.stopPropagation()}
                    />
                </div>
                <div className="relative aspect-square">
                    {file?.thumbnail ? (
                        <LazyLoadImage
                            src={file?.thumbnail}
                            alt={file?.filename}
                            className="w-full h-full object-cover rounded-t-lg"
							effect='blur'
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
                        <div data-no-select className="flex flex-col gap-1">
                            <Button
                                disabled={downloadProgress > 0}
                                onClick={() => {
                                    window.location.href = file?.shareUrl
                                }}
                                variant="ghost"
                                size="sm"
                                leftIcon={<Download className="h-4 w-4" />}
                            >
                                {downloadProgress > 0 && downloadingId === file?.fileId
                                    ? <ProgressBar value={downloadProgress} />
                                    : <span>Download</span>
                                }
                            </Button>
                            <Button
                                onClick={() => onShare(`/share/${file?.fileId}`)}
                                variant="ghost"
                                size="sm"
                                leftIcon={<Share2 className="h-4 w-4" />}
                                data-no-select
                            >
                                Share
                            </Button>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </motion.div>
    )
}

const RowFileCard = ({file,index,onShare,getFileIcon,selectedFiles,toggleFileSelection})=>{
    const [isUnlocked, setIsUnlocked] = useState(false);
    const [expirationText, setExpirationText] = useState('');
    const [unlockTime, setUnlockTime] = useState(null);
    const [unlockCountdown, setUnlockCountdown] = useState('');

    useEffect(() => {
        if (file?.isLocked && file?.unlockTime) {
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

    const isSelected = selectedFiles.includes(file.fileId);
    return (
        <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.2, delay: index * 0.05 }}
            className={`p-4 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer border-l-4 ${
                isSelected
                    ? 'bg-primary-50 dark:bg-primary-900/20 border-primary-500'
                    : 'border-transparent'
            }`}
            onClick={(e)=>{
                if ((e.target.closest('button') || e.target.closest('[data-no-select]'))) return;
                toggleFileSelection(file.fileId);
            }}
        >
            <div className="absolute -ml-2 mt-1">
                <input
                    type="checkbox"
                    onChange={()=>toggleFileSelection(file.fileId)}
                    checked={isSelected}
                    className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                    onClick={(e)=>e.stopPropagation()}
                />
            </div>
            <div className="flex-shrink-0 h-10 w-10 self-start sm:self-center ml-4 sm:ml-0">
                {file.thumbnail ? (
                    <LazyLoadImage
                        src={file?.thumbnail}
                        alt={file?.filename}
                        className="h-10 w-10 rounded object-cover"
                        effect='blur'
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
            <div className="flex flex-wrap sm:flex-nowrap gap-2 mt-2 sm:mt-0" data-no-select>
                <Button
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
            </div>
        </motion.div>

    )
}

