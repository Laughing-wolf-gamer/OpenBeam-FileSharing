import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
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
import { fetchAllFolders } from '../store-slice/upload-slice';


export const FolderHistoryPage = () => {
	const{
		isLoading,
		folderTree
	} = useSelector(state=> state.uploads)
	const dispatch = useDispatch();


	
	const navigate = useNavigate();
	const [viewMode, setViewMode] = useState('grid');
	const [searchQuery, setSearchQuery] = useState('');
	const [selectedFolders, setSelectedFolders] = useState([]);
	const [sortBy, setSortBy] = useState('date');
	const [sortDirection, setSortDirection] = useState('desc');
	const [showFilters, setShowFilters] = useState(false);
	const[page,setPage] = useState(1);
	const[searchParams, setSearchParams] = useSearchParams();

	// Mock data for uploaded folders
	const [folders] = useState([
		{
			id: 'folder1',
			name: 'Project Alpha Documents',
			totalFiles: 127,
			totalSize: 45600000, // ~45MB
			uploadedAt: '2024-02-20T10:30:00Z',
			status: 'completed',
			thumbnail: 'https://images.pexels.com/photos/1181467/pexels-photo-1181467.jpeg?auto=compress&cs=tinysrgb&w=300&h=200&dpr=1',
			description: 'Complete project documentation and assets',
			tags: ['project', 'documents', 'work'],
			downloadCount: 12,
			shareCount: 3,
			lastAccessed: '2024-02-21T14:20:00Z'
		},
		{
			id: 'folder2',
			name: 'Design Assets Collection',
			totalFiles: 89,
			totalSize: 156700000, // ~156MB
			uploadedAt: '2024-02-19T15:45:00Z',
			status: 'completed',
			thumbnail: 'https://images.pexels.com/photos/196644/pexels-photo-196644.jpeg?auto=compress&cs=tinysrgb&w=300&h=200&dpr=1',
			description: 'UI/UX design files and graphics',
			tags: ['design', 'ui', 'graphics'],
			downloadCount: 8,
			shareCount: 5,
			lastAccessed: '2024-02-20T09:15:00Z'
		},
		{
			id: 'folder3',
			name: 'Development Source Code',
			totalFiles: 234,
			totalSize: 23400000, // ~23MB
			uploadedAt: '2024-02-18T09:20:00Z',
			status: 'completed',
			thumbnail: 'https://images.pexels.com/photos/1181263/pexels-photo-1181263.jpeg?auto=compress&cs=tinysrgb&w=300&h=200&dpr=1',
			description: 'Complete source code repository',
			tags: ['code', 'development', 'source'],
			downloadCount: 15,
			shareCount: 2,
			lastAccessed: '2024-02-19T16:30:00Z'
		},
		{
			id: 'folder4',
			name: 'Marketing Materials',
			totalFiles: 67,
			totalSize: 89300000, // ~89MB
			uploadedAt: '2024-02-17T14:15:00Z',
			status: 'partial',
			thumbnail: 'https://images.pexels.com/photos/1181406/pexels-photo-1181406.jpeg?auto=compress&cs=tinysrgb&w=300&h=200&dpr=1',
			description: 'Brochures, presentations, and media files',
			tags: ['marketing', 'media', 'presentations'],
			downloadCount: 6,
			shareCount: 4,
			lastAccessed: '2024-02-18T11:45:00Z'
		},
		{
			id: 'folder5',
			name: 'Client Resources',
			totalFiles: 156,
			totalSize: 78900000, // ~78MB
			uploadedAt: '2024-02-16T11:30:00Z',
			status: 'completed',
			thumbnail: 'https://images.pexels.com/photos/1181354/pexels-photo-1181354.jpeg?auto=compress&cs=tinysrgb&w=300&h=200&dpr=1',
			description: 'Resources and documentation for clients',
			tags: ['client', 'resources', 'documentation'],
			downloadCount: 9,
			shareCount: 7,
			lastAccessed: '2024-02-17T13:20:00Z'
		},
		{
			id: 'folder6',
			name: 'Archive Backup 2024',
			totalFiles: 445,
			totalSize: 234500000, // ~234MB
			uploadedAt: '2024-02-15T16:45:00Z',
			status: 'completed',
			thumbnail: 'https://images.pexels.com/photos/1181298/pexels-photo-1181298.jpeg?auto=compress&cs=tinysrgb&w=300&h=200&dpr=1',
			description: 'Complete system backup archive',
			tags: ['backup', 'archive', 'system'],
			downloadCount: 3,
			shareCount: 1,
			lastAccessed: '2024-02-16T08:10:00Z'
		}
	]);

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
		navigate(`/folder-preview/${folderId}`);
	};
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
							onClick={() => navigate('/folder-upload')}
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
											<img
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

										<div className="mt-4 flex space-x-2">
											<Button
												variant="outline"
												size="sm"
												fullWidth
												onClick={() => handlePreviewFolder(folder.folderId)}
												leftIcon={<Eye className="h-4 w-4" />}
											>
												Preview
											</Button>
											<Button
												variant="ghost"
												size="sm"
												leftIcon={<Download className="h-4 w-4" />}
											>
												Download
											</Button>
										</div>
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
									initial={{ opacity: 0, x: -20 }}
									animate={{ opacity: 1, x: 0 }}
									transition={{ duration: 0.2, delay: index * 0.05 }}
									className={`p-4 flex items-center hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer ${
										selectedFolders.includes(folder.folderId) ? 'bg-primary-50 dark:bg-primary-900/20' : ''
									}`}
									onClick={() => toggleFolderSelection(folder.folderId)}
								>
									<div className="flex-shrink-0 h-12 w-12">
										{folder.thumbnail ? (
											<img
												src={folder.thumbnail}
												alt={folder.name}
												className="h-12 w-12 rounded object-cover"
											/>
										) : (
											<div className="h-12 w-12 rounded bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
												<FolderOpen className="h-6 w-6 text-gray-400" />
											</div>
										)}
									</div>
									<div className="ml-4 flex-1 min-w-0">
										<div className="flex items-center justify-between">
											<div className="flex-1 min-w-0">
												<p className="text-sm font-medium text-gray-900 dark:text-white truncate">
													{folder.name}
												</p>
												<p className="text-xs text-gray-500 dark:text-gray-400 truncate">
													{folder.note}
												</p>
											</div>
											<div className="ml-4 flex items-center space-x-4 text-sm text-gray-500 dark:text-gray-400">
												<span>{folder.totalFiles} files</span>
												<span>{formatBytes(folder.totalSize)}</span>
												<span>{new Date(folder.uploadedAt).toLocaleDateString()}</span>
												{/* <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(folder.status)}`}>
													{folder.status}
												</span> */}
											</div>
										</div>
									</div>
									<div className="ml-4 flex items-center gap-2">
										<Button
											variant="outline"
											size="sm"
											onClick={(e) => {
												e.stopPropagation();
												handlePreviewFolder(folder.folderId);
											}}
											leftIcon={<Eye className="h-4 w-4" />}
										>
											Preview
										</Button>
										<Button
											variant="ghost"
											size="sm"
											onClick={(e) => e.stopPropagation()}
											leftIcon={<Download className="h-4 w-4" />}
										>
											Download
										</Button>
										<Button
											variant="ghost"
											size="sm"
											onClick={(e) => e.stopPropagation()}
										>
											<MoreVertical className="h-4 w-4" />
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