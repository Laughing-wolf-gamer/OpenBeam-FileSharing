import React, { useState, useEffect } from 'react';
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
import { LazyLoadImage } from 'react-lazy-load-image-component';
import 'react-lazy-load-image-component/src/effects/blur.css';
import SEOManager from '../hooks/SEOManager';
import { CLIENT_URL } from '../config';
import { isBrowser } from '../utils/browser';

export const FolderHistoryPage = () => {
	const{
		folderTree
	} = useSelector(state=> state.uploads)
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

	const toggleFolderSelection = (folderId) => {
		setSelectedFolders(prev => 
		prev.includes(folderId)
			? prev.filter(id => id !== folderId)
			: [...prev, folderId]
		);
	};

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
			newParams.set(key, value); // Encoded automatically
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
						<h1 className="text-3xl font-bold text-gray-900 dark:text-white">Uploaded Folders</h1>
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

				{/* Folders Display */}
				{folderTree.length === 0 ? (
					<Card>
						<CardContent className="p-12 text-center">
							<FolderOpen className="h-12 w-12 text-gray-400 mx-auto mb-4" />
							<h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
								No folders found
							</h3>
							<p className="text-gray-500 dark:text-gray-400">
								{hasActiveFilters() 
									? 'Try adjusting your filters or search terms.'
									: 'Upload some folders to get started!'
								}
							</p>
							{hasActiveFilters() && (
								<Button
									variant="outline"
									className="mt-4"
									onClick={clearFilters}
								>
									Clear All Filters
								</Button>
							)}
						</CardContent>
					</Card>
				) : viewMode === 'grid' ? (
					<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
						{folderTree && folderTree.length > 0 && folderTree.map((folder, index) => (
							<motion.div
								key={folder?.folderId}
								initial={{ opacity: 0, scale: 0.9 }}
								animate={{ opacity: 1, scale: 1 }}
								transition={{ duration: 0.2, delay: index * 0.05 }}
							>
								<Card className={`cursor-pointer transition-all hover:shadow-lg ${
									selectedFolders.includes(folder?.folderId) ? 'ring-2 ring-primary-500' : ''
								}`}>
									<div
										className="relative aspect-video"
										onClick={() => toggleFolderSelection(folder.folderId)}
									>
										{folder.thumbnail ? (
											<LazyLoadImage
												src={folder.thumbnail}
												alt={folder.name}
												className="w-full h-full object-cover rounded-t-lg"
											/>
										) : (
											<div className="w-full h-full flex items-center justify-center bg-gray-100 dark:bg-gray-800 rounded-t-lg">
												<FolderOpen className="h-16 w-16 text-gray-400" />
											</div>
										)}
									</div>
									<CardContent className="p-4">
										<div className="flex items-start justify-between mb-2">
											<div className="flex-1 min-w-0">
												<h3 className="text-lg font-medium text-gray-900 dark:text-white truncate">
													{folder?.name}
												</h3>
												<p className="text-sm text-gray-500 dark:text-gray-400 truncate">
													{folder?.description}
												</p>
											</div>
											<Button
												variant="ghost"
												size="sm"
												className="ml-2"
											>
											<MoreVertical className="h-4 w-4" />
											</Button>
										</div>
										
										<div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
											<div className="flex items-center justify-between">
												<span className="flex items-center">
													<FileText className="h-4 w-4 mr-1" />
													{folder.totalFiles} files
												</span>
												<span className="flex items-center">
													<HardDrive className="h-4 w-4 mr-1" />
													{formatBytes(folder?.totalFolderSize)}
												</span>
											</div>
											<div className="flex items-center justify-between">
												<span className="flex items-center">
													<Download className="h-4 w-4 mr-1" />
													{folder.downloadCount} downloads
												</span>
												<span className="flex items-center">
													<Share2 className="h-4 w-4 mr-1" />
													{folder.shareCount} shares
												</span>
											</div>
											<div className="flex items-center text-xs">
												<Clock className="h-3 w-3 mr-1" />
												Uploaded {new Date(folder.createdAt).toLocaleDateString()}
											</div>
										</div>

										{/* {folder.tags.length > 0 && (
											<div className="mt-3 flex flex-wrap gap-1">
											{folder.tags.slice(0, 3).map((tag, tagIndex) => (
												<span
													key={tagIndex}
													className="px-2 py-1 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 text-xs rounded-full"
												>
												{tag}
												</span>
											))}
												{folder.tags.length > 3 && (
													<span className="px-2 py-1 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 text-xs rounded-full">
													+{folder.tags.length - 3}
													</span>
												)}
											</div>
										)} */}

										<Button
											variant="outline"
											size="sm"
											fullWidth
											onClick={() => handlePreviewFolder(folder.folderId)}
											leftIcon={<Eye className="h-4 mt-4 w-full flex space-x-2" />}
										>
											Preview
										</Button>
									</CardContent>
								</Card>
							</motion.div>
						))}
					</div>
				) : (
					<Card>
						<div className="divide-y divide-gray-200 dark:divide-gray-700">
							{folderTree.map((folder, index) => (
								<motion.div
									key={index}
									initial={{ opacity: 0, y: 10 }}
									animate={{ opacity: 1, y: 0 }}
									transition={{ duration: 0.25, delay: index * 0.05 }}
									className={`group flex items-center p-4 rounded-lg transition-colors ${
									selectedFolders.includes(folder.folderId)
										? 'bg-primary-50 dark:bg-primary-900/20'
										: 'hover:bg-gray-50 dark:hover:bg-gray-800'
									} cursor-pointer`}
									onClick={() => toggleFolderSelection(folder.folderId)}
								>
									{/* Thumbnail */}
									<div className="flex-shrink-0 h-12 w-12">
									{folder.thumbnail ? (
										<LazyLoadImage
										src={folder.thumbnail}
										alt={folder.name}
										className="h-12 w-12 rounded-lg object-cover shadow-sm"
										effect="blur"
										/>
									) : (
										<div className="h-12 w-12 rounded-lg bg-gray-100 dark:bg-gray-800 flex items-center justify-center shadow-sm">
										<FolderOpen className="h-6 w-6 text-gray-400" />
										</div>
									)}
									</div>

									{/* Info */}
									<div className="ml-4 flex-1 min-w-0">
										<p className="text-sm font-medium text-gray-900 dark:text-white truncate">
											{folder.name}
										</p>
										<p className="text-xs text-gray-500 dark:text-gray-400 truncate">
											{folder?.description || 'No description'}
										</p>

										{/* Meta */}
										<div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
											<span>{folder.totalFiles} files</span>
											<span>{formatBytes(folder.totalFolderSize)}</span>
											<span>{new Date(folder.createdAt).toLocaleDateString()}</span>
										</div>
									</div>

									{/* Actions */}
									<div className="ml-4 opacity-0 group-hover:opacity-100 transition-opacity">
										<Button
											variant="outline"
											size="sm"
											onClick={(e) => {
												e.stopPropagation();
												handlePreviewFolder(folder.folderId);
											}}
											className="flex items-center gap-1"
										>
											<Eye className="h-4 w-4" />
											Preview
										</Button>
									</div>
								</motion.div>
							))}
						</div>
					</Card>
				)}
			</div>
		</div>
	);
};