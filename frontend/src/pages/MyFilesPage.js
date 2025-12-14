import React, { Fragment, useEffect, useState, useCallback, useMemo } from 'react';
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
import { CLIENT_URL, fileTypeOptions, getTimeAgo, sortOptions } from '../config';
import { ProgressBar } from '../components/ui/ProgressBar';
import { useSearchParams } from 'react-router-dom';
import logger from '../utils/logger.utils';
import { LazyLoadImage } from 'react-lazy-load-image-component';
import 'react-lazy-load-image-component/src/effects/blur.css';
import SEOManager from '../hooks/SEOManager';
import { ZipFilesModal } from '../components/ZipFilesModal';
import { useUnlockCountdown } from '../hooks/useUnlockCountdown';
import { useExpirationCountdown } from '../hooks/useExpirationCountdown';

export const MyFilesPage = () => {
	const{files,isLoading:uploadLoading,Pagination} = useSelector(state => state.uploads);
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

	const toggleFileSelection = useCallback((id) => {
		setSelectedFiles(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
	}, [selectedFiles]);
	const clearSelection = useCallback(() => setSelectedFiles([]), []);
	const selectAllOnPage = useCallback(() => {
		if (files?.length) setSelectedFiles(files.map(f => f.fileId));
	}, [files]);
	const bulkDelete = useCallback(async () => {
		if (!selectedFiles.length) return;
		clearSelection();
		try {
			if(selectedFiles.length === 1){
				await dispatch(deleteUploads(selectedFiles[0])).unwrap();
			}else{
				await dispatch(deleteBulk(selectedFiles)).unwrap();
			}
		} catch {
			logger.error("Error occurred while deleting files");
		} finally {
			refreshAllUploads?.();
		}
	}, [selectedFiles, dispatch, clearSelection]);
	const handleToggleFilterParam = useCallback((key, value) => {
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
	}, [searchParams]);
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
	const handleFindKeywoard = useCallback((e) => {
        e.preventDefault();
        if(searchQuery.trim() !== ''){
            handleToggleFilterParam('keyword', searchQuery);
        }else{
			handleToggleFilterParam('keyword', '');
		}
    }, [searchQuery, handleToggleFilterParam]);
	useEffect(() => {
		if(Pagination){
			setPage(Pagination?.page);
		}
	}, [Pagination,files])
	// Keep local page in sync with server response
	useEffect(() => {
	    if (Pagination?.page && Pagination.page !== page) {
	        setPage(Pagination.page);
	    }
	}, [Pagination?.page]); // avoid extra deps

	// Refetch uploads whenever page or filters (URL params) change
	const refreshAllUploads = useCallback(() => {
	    // Build query object from URL params so backend receives filters/sort
	    const queryObj = Object.fromEntries(searchParams.entries());
	    dispatch(fetchAllUploads({ page, ...queryObj }));
	}, [dispatch, page, searchParams]);

	// Trigger on page change
	useEffect(() => {
	    refreshAllUploads();
	}, [page, refreshAllUploads]);

	// Trigger on query param changes
	useEffect(() => {
	    refreshAllUploads();
	}, [searchParams, refreshAllUploads]);

	// Pagination controls
	const nextPage = useCallback(() => {
	    const totalPages = Pagination?.totalPages || 1;
	    setPage((prev) => Math.min(totalPages, prev + 1));
	}, [Pagination?.totalPages]);

	const previousPage = useCallback(() => {
	    setPage((prev) => Math.max(1, prev - 1));
	}, []);

	// Update URL params when sort changes; searchParams effect will refetch
	useEffect(() => {
	    const newParams = new URLSearchParams(searchParams.toString());
	    if (sortBy?.trim()) newParams.set('sortBy', sortBy); else newParams.delete('sortBy');
	    if (sortDirection?.trim()) newParams.set('sortDirection', sortDirection); else newParams.delete('sortDirection');
	    setSearchParams(newParams);
	}, [sortBy, sortDirection]); // searchParams will be updated by setSearchParams

	// Initial load after auth
	useEffect(()=>{
	    if(!user && !isLoading){
	        navigate('/login',{ state: { from: location } });
	    }else{
	        refreshAllUploads();
	    }
	    // eslint-disable-next-line react-hooks/exhaustive-deps
	},[user, isLoading]);

	const removeFile = useCallback(async (fileId) => {
		try {
			await dispatch(deleteUploads(fileId)).unwrap();
		} catch (error) {
			logger.error("Error occurred while deleting file");
		}finally{
			refreshAllUploads();
		}
	}, [dispatch, refreshAllUploads]);
	const hasActiveFilters = useMemo(() => {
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
	}, [searchParams]);
	const getQueryParam = useCallback((key) => searchParams.get(key), [searchParams]);
	const clearAllFilters = useCallback(() => {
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
	}, [searchParams]);
	const handleZipFiles = useCallback(async (options) => {
		try {
			await dispatch(mergeFileToZip({
				fileIds: selectedFiles,
				...options
			})).unwrap();
		} catch (err) {
			logger.error("Failed to zip files", err);
		}finally{
			refreshAllUploads?.();
			setSelectedFiles([])
		}
	}, [dispatch, selectedFiles,refreshAllUploads]);
	const getFileIcon = useCallback((type, filename = '') => {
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
	}, []);
	const location = useLocation();
	useEffect(()=>{
		if(!user && !isLoading){
			navigate('/login',{ state: { from: location } });
		}else{
			// dispatch(fetchAllUploads());
			refreshAllUploads?.()
		}

	},[])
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
						<h1 className="text-3xl font-bold text-gray-900 dark:text-white">
						Your Recent Uploads
						</h1>
						<h4 className="mt-1 text-lg text-gray-600 dark:text-gray-400">
						Manage and organize your uploaded files
						</h4>
					</div>

					<div className="mt-4 md:mt-0 flex flex-col sm:flex-row gap-3 w-full md:w-auto">
						{selectedFiles.length > 0 && (
							<div className="flex flex-col sm:flex-row gap-2 flex-1 sm:flex-none bg-primary-50 items-center dark:bg-primary-900/30 px-3 py-2 rounded-md text-sm">
								<span className="font-medium text-center text-primary-700 dark:text-primary-300">
									{selectedFiles.length} selected
								</span>

								<div className="flex flex-wrap gap-2">
									<Button
										size="sm"
										variant="destructive"
										onClick={bulkDelete}
									>
										Delete
									</Button>

									<Button
										size="sm"
										variant="secondary"
										onClick={selectAllOnPage}
									>
										Select All
									</Button>

									<Button
										size="sm"
										variant="secondary"
										onClick={clearSelection}
									>
										Clear
									</Button>

									<Button
										size="sm"
										variant="default"
										className="bg-indigo-600 hover:bg-indigo-700 text-white"
										onClick={() => setShowZipModal(true)}
									>
										Zip Selected
									</Button>
								</div>
							</div>

						)}

						<Button
							leftIcon={<FileUp className="h-5 w-5" />}
							onClick={() => navigate("/upload")}
							className="w-full sm:w-auto"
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
									{hasActiveFilters && (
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
											disabled={!hasActiveFilters}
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
							<div className="flex flex-col gap-6">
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
										isSelected={selectedFiles.includes(file.fileId)}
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
								disabled={Pagination?.page >= Pagination?.totalPages}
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
						isLoading = {uploadLoading}
					/>
				)
			}
		</div>
	);
};

export const GridFileCard = ({
	file,
	index,
	onShare,
	getFileIcon,
	selectedFiles,
	toggleFileSelection,
}) => {
	const { isUnlocked, unlockCountdown } = useUnlockCountdown(file?.unlockTime);
	const expirationText = useExpirationCountdown(file?.expiresAt);
	const isSelected = selectedFiles.includes(file.fileId);
	logger.log("Rendering GridFileCard for file:", file.fileId, "IsSelected:", isSelected);
	return (
		<motion.div
			initial={{ opacity: 0, scale: 0.9 }}
			animate={{ opacity: 1, scale: 1 }}
			transition={{ duration: 0.25, delay: index * 0.05 }}
			onClick={() => {
				toggleFileSelection(file.fileId);
			}}
		>
			<Card
				className={`relative cursor-pointer transition-shadow hover:shadow-lg 
				${isSelected ? "ring-2 ring-primary-500 ring-offset-2" : ""}`}
				
			>
				{/* Thumbnail */}
				<div className="relative aspect-square">
					{file?.thumbnail ? (
						<LazyLoadImage
							src={file.thumbnail}
							alt={file.filename}
							effect="blur"
							className="w-full h-full object-cover rounded-t-lg"
						/>
					) : (
						<div className="w-full h-full flex items-center justify-center bg-gray-100 dark:bg-gray-800 rounded-t-lg">
						{React.createElement(
							getFileIcon(file.filename.split(".").pop() || "zip"),
							{ className: "h-16 w-16 text-gray-400" }
						)}
						</div>
					)}
				</div>

				{/* Info */}
				<CardContent className="p-4">
					<div className="flex items-start justify-between">
						<div className="flex-1 min-w-0">
						<p className="text-sm font-medium truncate text-gray-900 dark:text-white">
							{file.filename}
						</p>
						<p className="text-xs text-gray-500 dark:text-gray-400">
							{formatBytes(file.size)}
						</p>

						{file?.isLocked && !isUnlocked && (
							<p className="mt-1 text-xs text-yellow-600 dark:text-yellow-400">
								Unlocks in: {unlockCountdown}
							</p>
						)}
						{expirationText && (
							<p className="mt-1 text-xs text-gray-600 dark:text-white">
								{expirationText}
							</p>
						)}
						</div>

						{/* Actions */}
						<div data-no-select className="flex flex-col gap-1">
							<motion.a
								href={file.shareUrl}
								target='_blank'
							>
								<Button
									variant="ghost"
									size="sm"
									leftIcon={<Download className="h-4 w-4" />}
								>
									Download
								</Button>
							</motion.a>
							<motion.a
								href={`/share/${file.fileId}`}
								target='_blank'
							>
								<Button
									variant="ghost"
									size="sm"
									leftIcon={<Share2 className="h-4 w-4" />}
								>
									Share
								</Button>
							</motion.a>
						</div>
					</div>
				</CardContent>
			</Card>
		</motion.div>
	);
};

/* 📑 Row Card */
export const RowFileCard = ({
	file,
	index,
	getFileIcon,
	selectedFiles,
	toggleFileSelection,
	isSelected,
}) => {
	const { isUnlocked, unlockCountdown } = useUnlockCountdown(file?.unlockTime);
	const expirationText = useExpirationCountdown(file?.expiresAt);
	return (
		<motion.div
			initial={{ opacity: 0, x: -20 }}
			animate={{ opacity: 1, x: 0 }}
			transition={{ duration: 0.25, delay: index * 0.05 }}
			className={`p-4 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer border-l-4 
				${isSelected ? 'bg-primary-50 dark:bg-primary-900/20 border-primary-500' : 'border-transparent'}`}
			onClick={() => {
				toggleFileSelection(file.fileId);
			}}
		>
			{/* Icon/Thumb */}
			<div className="flex-shrink-0 h-10 w-10 self-start sm:self-center ml-2 sm:ml-0">
				{file?.thumbnail ? (
					<LazyLoadImage
						src={file.thumbnail}
						alt={file.filename}
						effect="blur"
						className="h-10 w-10 rounded object-cover"
					/>
				) : (
					<div className="h-10 w-10 rounded bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
						{React.createElement(getFileIcon("zip"), {
							className: "h-5 w-5 text-gray-400",
						})}
					</div>
				)}
			</div>

			{/* Info */}
			<div className="flex-1 min-w-0">
				<p className="text-sm font-medium truncate text-gray-900 dark:text-white">
					{file.filename}
				</p>
				<p className="text-xs text-gray-500 dark:text-gray-400">
					{formatBytes(file.size)} • Uploaded{" "}
					{getTimeAgo(file.createdAt)}
				</p>

				{file?.isLocked && !isUnlocked && unlockCountdown && (
					<p className="text-xs text-yellow-600 dark:text-yellow-400 mt-0.5">
						🔒 Unlocks in: {unlockCountdown}
					</p>
				)}
				{expirationText && (
					<p className="text-xs text-gray-400 mt-0.5">⏳ {expirationText}</p>
				)}
			</div>

			{/* Actions */}
			<div className="flex flex-wrap sm:flex-nowrap gap-2 mt-2 sm:mt-0">
				<motion.a
					href={file.shareUrl}
					target='_blank'
				>
					<Button
						variant="ghost"
						size="sm"
						leftIcon={<Download className="h-4 w-4" />}
					>
						Download
					</Button>
				</motion.a>
				<motion.a
					href={`/share/${file.fileId}`}
					target='_blank'
				>
					<Button
						variant="ghost"
						size="sm"
						leftIcon={<Share2 className="h-4 w-4" />}
					>
						Share
					</Button>
				</motion.a>
			</div>
		</motion.div>
	);
};