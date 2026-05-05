import React, { useState, useEffect, useMemo, lazy, useCallback } from 'react';
import { useNavigate, useSearchParams ,useLocation} from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
	FolderOpen, 
	Search, 
	Filter, 
	Grid, 
	List, 
	Download, 
	Share2, 
	Trash2, 
	Eye,
	Calendar,
	HardDrive,
	FileText,
	Archive,
	Clock,
	ChevronDown,
	X,
	MoreVertical
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card, CardContent } from '../components/ui/Card';
import { formatBytes } from '../utils/fileUtils';
import { useDispatch, useSelector } from 'react-redux';
import { fetchAllFolders, removeFolder, removeFoldersBulk } from '../store-slice/upload-slice';
import SEOManager from '../hooks/SEOManager';
import { CLIENT_URL } from '../config';
import { isBrowser } from '../utils/browser';
import logger from '../utils/logger.utils';
import { useToast } from '../hooks/use-toast';
const FolderCard = lazy(()=> import('../components/common/FolderCard'));
const EmptyFolderState = lazy(()=> import('../components/common/EmptyFolderState'));
const MAX_SELECTED_FILES = 5; // Limit for maximum selectable folders for bulk actions
export const FolderHistoryPage = () => {
	const{
		folderTree
	} = useSelector(state=> state.uploads)
	const{
		toast
	} = useToast();
	const dispatch = useDispatch();
	const location = useLocation();
	const navigate = useNavigate();
	const [viewMode, setViewMode] = useState('grid');
	const [searchQuery, setSearchQuery] = useState('');
	const [selectedFolders, setSelectedFolders] = useState([]);
	const [sortBy, setSortBy] = useState('date');
	const [sortDirection, setSortDirection] = useState('desc');
	const [showFilters, setShowFilters] = useState(false);
	const[page,setPage] = useState(1);
	const[searchParams, setSearchParams] = useSearchParams();

	const toggleFolderSelection = useCallback((folderId) => {
		logger.info(`FolderCard: Toggling selection for folder ${folderId}`);
		if(!folderId) return;
		const isSelected = selectedFolders.includes(folderId);
		if (isSelected) {
			setSelectedFolders((prev) => prev.filter((id) => id !== folderId));
			return;
		}
		const canSelectMore = selectedFolders.length < MAX_SELECTED_FILES;
		if(!canSelectMore){
			logger.warn(`Selection limit of ${MAX_SELECTED_FILES} reached. Cannot select more files.`);
			toast({
				title: "Selection Limit Reached",
				description: `You can only select up to ${MAX_SELECTED_FILES} files at a time.`,
				variant: "warning"
			});
			return;
		}
		setSelectedFolders((prev)=> {
			if(prev.includes(folderId)){
				return prev.filter(id => id !== folderId);
			}else{
				return [...prev, folderId];
			}
		})
	},[selectedFolders]);
	logger.info(`FolderHistoryPage: Rendered with`,selectedFolders);

	const handleSortChange = (newSortBy) => {
		if (sortBy === newSortBy) {
			setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
		} else {
			setSortBy(newSortBy);
			setSortDirection('desc');
		}
	};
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
			newParams.set(key, value);
			setSearchParams(newParams);
		}
	};
	const handleDeleteFolder = () => {
		if(selectedFolders.length > 1) {
			dispatch(removeFoldersBulk(selectedFolders));
		}else{
			dispatch(removeFolder(selectedFolders[0]));
		}
	}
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

	const sortOptions = [
		{ value: 'date', label: 'Upload Date' },
		{ value: 'name', label: 'Name' },
		{ value: 'size', label: 'Folder Size' },
		{ value: 'files', label: 'File Count' },
		{ value: 'downloads', label: 'Downloads' }
	];

	const statusOptions = [
		{ value: '', label: 'All Status' },
		{ value: 'completed', label: 'Completed' },
		{ value: 'partial', label: 'Partial' },
		{ value: 'failed', label: 'Failed' }
	];

	const getStatusColor = (status) => {
		switch (status) {
		case 'completed':
			return 'text-success-600 bg-success-100 dark:bg-success-900/20';
		case 'partial':
			return 'text-warning-600 bg-warning-100 dark:bg-warning-900/20';
		case 'failed':
			return 'text-error-600 bg-error-100 dark:bg-error-900/20';
		default:
			return 'text-gray-600 bg-gray-100 dark:bg-gray-800';
		}
	};

	const handlePreviewFolder = (folderId) => {
		if(!isBrowser) return;
		window.open(`/folder-preview/${folderId}`, "_blank", "noopener,noreferrer");
	};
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
	const clearFilters = () => {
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
	const refreshAllUploads = ()=>{
		dispatch(fetchAllFolders({page,limit:10}));
	}
	const isEmpty = useMemo(()=> folderTree?.length <= 0, [folderTree]);

	const renderedFolders = useMemo(() => {

		return folderTree.map(
			(folder, index) => (
				<FolderCard
					key={folder.folderId}
					folder={folder}
					index={index}
					viewMode={viewMode}
					isSelected={
						selectedFolders.includes(
							folder.folderId
						)
					}
					toggleFolderSelection={
						toggleFolderSelection
					}
					handlePreviewFolder={
						handlePreviewFolder
					}
				/>

			)
		);

	}, [
		folderTree,
		selectedFolders,
		viewMode,
		toggleFolderSelection
	]);
	useEffect(()=>{
		refreshAllUploads?.();
	},[page,searchParams])
	return (
		<div className='bg-gray-50 dark:bg-gray-900'>
			<SEOManager
				pageType='download'
				title={"Folder History - Openbeam"}
				description={
					"View the history of your uploaded folders on Openbeam. Track changes, access previous versions, and manage your folder uploads with ease."
				}
				keywords={
					"folder history, uploaded folders, file management, Openbeam"
				}
				canonical={`${CLIENT_URL}/folder-history`}
			/>
			<div className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				<div className="md:flex md:items-center md:justify-between mb-8">
					<div>
						<h2 className="text-3xl font-bold text-gray-900 dark:text-white">Uploaded Folders</h2>
						<p className="mt-1 text-lg text-gray-600 dark:text-gray-400">
							View and manage your uploaded folder structures ({folderTree.length} folders)
						</p>
					</div>
					<div className="mt-4 md:mt-0">
						<Button
							leftIcon={<FolderOpen className="h-5 w-5" />}
							onClick={() => navigate('/folder-upload',{state:location})}
						>
							Upload New Folder
						</Button>
					</div>
				</div>

				{/* Search and Controls */}
				<Card className="mb-8">
					<CardContent className="p-6">
					<div className="flex flex-col lg:flex-row gap-4">
						{/* Search */}
						<div className="flex-1">
							<Input
								type="text"
								placeholder="Search folders..."
								value={searchQuery}
								onChange={(e) => setSearchQuery(e.target.value)}
								leftIcon={<Search className="h-5 w-5" />}
								fullWidth
							/>
						</div>

						{/* Sort By */}
						<div className="flex gap-2">
						<div className="relative">
							<select
								value={`${sortBy}-${sortDirection}`}
								onChange={(e) => {
									const [newSortBy, newDirection] = e.target.value.split('-');
									setSortBy(newSortBy);
									setSortDirection(newDirection);
								}}
								className="appearance-none bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md dark:text-white px-4 py-2 pr-8 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
							>
								{sortOptions.map(option => (
									<React.Fragment key={option.value}>
										<option value={`${option.value}-desc`}>
											{option.label} (Newest/Largest First)
										</option>
										<option value={`${option.value}-asc`}>
											{option.label} (Oldest/Smallest First)
										</option>
									</React.Fragment>
								))}
							</select>
							<ChevronDown className="absolute right-2 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
						</div>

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

					{/* Advanced Filters */}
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

							{/* Status */}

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
									/>
									<Input
										type="number"
										value={getQueryParam('sizeRangeMax')}
										onChange={(e) => handleToggleFilterParam('sizeRangeMax', e.target.value)}
										placeholder="Max size"
									/>
								</div>
							</div>

							{/* Filter Actions */}
							<div className="flex flex-col justify-end">
								<div className="space-y-2">
									<Button
										variant="outline"
										fullWidth
										onClick={clearFilters}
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
						</div>
						</motion.div>
					)}
					</CardContent>
				</Card>

				{/* Active Filters Display */}
				{hasActiveFilters() && (
					<div className="mb-6">
						<div className="flex flex-wrap gap-2">
							<span className="text-sm text-gray-600 dark:text-gray-400">Active filters:</span>
							{getQueryParam('dateRangeStart') && (
								<span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-primary-100 dark:bg-primary-900 text-primary-800 dark:text-primary-200">
									From: {getQueryParam('dateRangeStart')}
									<button
										onChange={(e) => handleToggleFilterParam('dateRangeStart', '')}
										className="ml-1 hover:text-primary-600"
									>
										<X className="h-3 w-3" />
									</button>
								</span>
							)}
						</div>
					</div>
				)}

				{/* Selected Folders Actions */}
				{selectedFolders.length > 0 && (
					<motion.div
						initial={{ opacity: 0, y: 20 }}
						animate={{ opacity: 1, y: 0 }}
						className="fixed bottom-4 left-1/2 transform -translate-x-1/2 bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4 flex items-center gap-4 z-50"
					>
						<span className="text-sm text-gray-600 dark:text-gray-400">
							{selectedFolders.length} selected
						</span>
						<div className="flex gap-2">
							<Button
								variant="outline"
								size="sm"
								leftIcon={<Download className="h-4 w-4" />}
							>
								Download
							</Button>
							<Button
								variant="outline"
								size="sm"
								leftIcon={<Share2 className="h-4 w-4" />}
							>
								Share
							</Button>
							<Button
								variant="outline"
								size="sm"
								leftIcon={<Archive className="h-4 w-4" />}
							>
								Archive
							</Button>
							<Button
								onClick={handleDeleteFolder}
								variant="outline"
								size="sm"
								leftIcon={<Trash2 className="h-4 w-4" />}
								className="text-error-600 hover:text-error-700"
							>
								Delete
							</Button>
						</div>
					</motion.div>
				)}

				{isEmpty ? (

					<EmptyFolderState
						hasActiveFilters={hasActiveFilters}
						clearFilters={clearFilters}
					/>

				) : viewMode === "grid" ? (

					<div className="
						grid
						grid-cols-1
						sm:grid-cols-2
						lg:grid-cols-3
						gap-6
					">
						{renderedFolders}
					</div>

				) : (

					<Card>
						<div className="divide-y">
							{renderedFolders}
						</div>
					</Card>

				)}
			</div>
		</div>
	);
};