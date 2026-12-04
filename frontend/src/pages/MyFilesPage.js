import React, { Fragment, useEffect, useState, useCallback, useMemo, memo, lazy } from 'react';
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
	ChevronDown,
	RefreshCw
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card, CardContent } from '../components/ui/Card';
import { formatBytes } from '../utils/fileUtils';
import { useDispatch, useSelector } from 'react-redux';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { deleteBulk, deleteUploads, fetchAllUploads, mergeFileToZip, replaceUploadedFile } from '../store-slice/upload-slice';
import { CLIENT_URL, fileTypeOptions, getTimeAgo, sortOptions } from '../config';
import { useSearchParams } from 'react-router-dom';
import logger from '../utils/logger.utils';
import SEOManager from '../hooks/SEOManager';
import { useUnlockCountdown } from '../hooks/useUnlockCountdown';
import { useExpirationCountdown } from '../hooks/useExpirationCountdown';
import { useToast } from '../hooks/use-toast';
import { hasSubscriptionFeature, SUBSCRIPTION_FEATURES } from '../utils/subscriptionEntitlements';


import ZipFilesModal from '../components/ZipFilesModal';
import GridFileCard from '../components/common/GridFileCard';
import RowFileCard from '../components/common/RowFileCard';
import FileHistoryCard, { isUnavailableFile } from '../components/common/FileHistoryCard';
const MAX_SELECTED_FILES = 5;
export const MyFilesPage = () => {
	const location = useLocation();
	const{
		files,
		isLoading:uploadLoading,
		Pagination
	} = useSelector(state => state.uploads);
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
	const {toast} = useToast();
	const canReplaceFiles = useMemo(() => (
		hasSubscriptionFeature(user, SUBSCRIPTION_FEATURES.FILE_REPLACE_KEEP_LINK)
	), [user]);

	const toggleFileSelection = useCallback((id) => {
		if(!id) return;
		setSelectedFiles((prev) => (
			prev.includes(id)
				? prev.filter((currentId) => currentId !== id)
				: [...prev, id]
		));
	}, []);
	const clearSelection = useCallback(() => setSelectedFiles([]), []);
	const selectAllOnPage = useCallback(() => {
		if(!files?.length) return;
		setSelectedFiles((prev) => [...new Set([...prev, ...files.filter(f => !isUnavailableFile(f)).map((f) => f.fileId)])]);
	}, [files]);
	const openFileSettings = useCallback((file) => {
		if (!file?.fileId) return;
		navigate(`/files/${file.fileId}/settings`);
	}, [navigate]);


	const bulkDelete = useCallback(async () => {
		if(selectedFiles.length <= 0){
			toast({
				title: "No Files Selected",
				description: "Please select at least one file to delete.",
				variant: "warning"
			})
			return;
		}
		if(selectedFiles.length > MAX_SELECTED_FILES){
			toast({
				title: "Selection Limit Exceeded",
				description: `You have selected ${selectedFiles.length} files. Please select fewer than ${MAX_SELECTED_FILES} files to perform bulk actions.`,
				variant: "warning"
			});
			return;
		}
		try {
			if(selectedFiles.length === 1){
				await dispatch(deleteUploads(selectedFiles[0])).unwrap();
			}else{
				await dispatch(deleteBulk(selectedFiles)).unwrap();
			}
		} catch (error) {
			logger.error("Error occurred while deleting files",error);
		}finally{
			clearSelection?.();
            dispatch(fetchAllUploads({ ...Object.fromEntries(searchParams.entries()), page, includeHistory: true }));
		}
	}, [selectedFiles, dispatch, clearSelection, searchParams, page]);

	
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
			newParams.set(key, value);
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
	}, [sortBy, sortDirection, searchParams, setSearchParams]);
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
	}, [Pagination?.page]);
	const refreshAllUploads = useCallback(() => {
	    const queryObj = Object.fromEntries(searchParams.entries());
	    dispatch(fetchAllUploads({ page, ...queryObj, includeHistory: true }));
	}, [dispatch, page, searchParams]);

	useEffect(() => {
		refreshAllUploads?.();
	}, [page, searchParams.toString()]);

	const nextPage = useCallback(() => {
	    const totalPages = Pagination?.totalPages || 1;
	    setPage((prev) => Math.min(totalPages, prev + 1));
	}, [Pagination?.totalPages]);

	const previousPage = useCallback(() => {
	    setPage((prev) => Math.max(1, prev - 1));
	}, []);


	useEffect(()=>{
	    if(!user && !isLoading){
	        navigate('/login',{ state: { from: location } });
	    }else{
	        refreshAllUploads();
	    }
	},[user, isLoading, navigate, location, refreshAllUploads]);

	const removeFile = useCallback(async (fileId) => {
		try {
			await dispatch(deleteUploads(fileId)).unwrap();
		} catch (error) {
			logger.error("Error occurred while deleting file");
		}finally{
			refreshAllUploads();
		}
	}, [dispatch, refreshAllUploads]);

	const handleReplaceFile = useCallback(async (fileId, replacementFile) => {
		if (!canReplaceFiles) {
			toast({
				title: 'Premium Feature',
				description: 'Replace File Without Changing Link requires premium subscription.',
				variant: 'warning',
			});
			return;
		}

		try {
			await dispatch(replaceUploadedFile({ id: fileId, file: replacementFile })).unwrap();
			toast({
				title: 'Success',
				description: 'File replaced without changing link.',
				variant: 'success',
			});
			refreshAllUploads?.();
		} catch (error) {
			toast({
				title: 'Replace Failed',
				description: error?.message || 'Unable to replace file',
				variant: 'destructive',
			});
		}
	}, [dispatch, canReplaceFiles, refreshAllUploads, toast]);
	const hasActiveFilters = useMemo(() => {
		const filterKeys = [
			'status',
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
			'status',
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

	return (
		<div className='bg-gray-50 dark:bg-gray-900 min-h-screen'>
			<SEOManager
				pageType='webpage'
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
						<h2 className="text-3xl font-bold text-gray-900 dark:text-white">
							Your Recent Uploads
						</h2>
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
							disabled={uploadLoading}
							isLoading = {uploadLoading}
							leftIcon={<RefreshCw className="h-5 w-5" />}
							onClick={refreshAllUploads}
							className="w-full sm:w-auto"
							variant='ghost'
						>
							Refresh
						</Button>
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
							{files.map((file, index) => isUnavailableFile(file) ? <FileHistoryCard key={file._id} file={file} /> : (
								<GridFileCard
									key={file._id}
									index={index}
									file={file}
									onOpenSettings={openFileSettings}
									OnDelete={removeFile}
									getFileIcon={getFileIcon}
									selectedFiles={selectedFiles}
									toggleFileSelection={toggleFileSelection}
									onReplace={handleReplaceFile}
									canReplace={canReplaceFiles}
								/>
							))}
						</div>
					) : (
						<Card>
							<div className="flex flex-col gap-6">
								{files.map((file, index) => isUnavailableFile(file) ? <FileHistoryCard key={file._id} file={file} /> : (
									<RowFileCard
										key={file._id}
										index={index}
										file={file}
										onOpenSettings={openFileSettings}
										OnDelete={removeFile}
										getFileIcon={getFileIcon}
										selectedFiles={selectedFiles}
										toggleFileSelection={toggleFileSelection}
										isSelected={selectedFiles.includes(file.fileId)}
										onReplace={handleReplaceFile}
										canReplace={canReplaceFiles}
									/>
								))}
							</div>
						</Card>
					)
				) : (
					<div className="text-center py-20">
						<div className="text-gray-400 dark:text-gray-500 mb-4">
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

