import React, { useEffect, useState, useRef } from 'react';
import { Upload, Search, Filter, Image, Video, FileText, Trash2, Download, Eye, Grid, List, RefreshCw } from 'lucide-react';
import { formatBytes, paginationOptions } from '../config';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';


export function Media() {
	const{
		medias,
		mediaPagination,
		createNewMedia,
		deleteMedia,
		deleteBulkMedia,
		refreshAllMedia,
	} = useData();
	const [page, setPage] = useState(mediaPagination?.page || 1);
	const [limit, setLimit] = useState(mediaPagination?.limit || 6);

	const { hasPermission, user } = useAuth();
	const [viewMode, setViewMode] = useState('grid');
	const [searchTerm, setSearchTerm] = useState('');
	const [showUpload, setShowUpload] = useState(false);
	const [selectedFiles, setSelectedFiles] = useState([]);
	const [uploadFiles, setUploadFiles] = useState([]); // {file, preview, name}
	const [uploadCategory, setUploadCategory] = useState('uncategorized');

	const categories = ['all', 'backgrounds', 'logos', 'blog-images','profile-photo', 'documents', 'videos'];
	const uploadCategories = ['uncategorized', ...categories.filter(c => c !== 'all')];

	const [searchParams, setSearchParams] = useSearchParams();
	const lastFetchRef = useRef('');

	// Single guarded sync from server pagination -> local state
	useEffect(() => {
		if (!mediaPagination) return;
		setPage(p => (p === mediaPagination.page ? p : mediaPagination.page));
		setLimit(l => (l === mediaPagination.limit ? l : mediaPagination.limit));
	}, [mediaPagination]);

	// Fetch media when page/limit OR filters (in URL) change, prevent duplicate calls
	useEffect(() => {
		const keyword = searchParams.get('keyword') || undefined;
		const type = searchParams.get('type') || undefined;
		const category = searchParams.get('category') || undefined;

		const fetchKey = JSON.stringify({ page, limit, keyword, type, category });
		if (fetchKey === lastFetchRef.current) return; // prevent identical repeat
		lastFetchRef.current = fetchKey;

		refreshAllMedia(page, limit);
	}, [page, limit, searchParams, refreshAllMedia]);

	const getFileIcon = (type) => {
		switch (type) {
			case 'image': return <Image className="w-5 h-5" />;
			case 'video': return <Video className="w-5 h-5" />;
			case 'document': return <FileText className="w-5 h-5" />;
			default: return <FileText className="w-5 h-5" />;
		}
	};
	const handleToggleFilterParam = (key, value) => {
		const currentValue = searchParams.get(key);
		const newParams = new URLSearchParams(searchParams.toString());

		if (!value || value === '' || value === 'all') {
			if (currentValue) {
				newParams.delete(key);
			}
		} else if (currentValue !== value) {
			newParams.set(key, value);
		}
		setSearchParams(newParams, { replace: true });
		setPage(1); // reset to first page when filter changes
	};
	const handleFindKeyword = (e) => {
        e.preventDefault();
        handleToggleFilterParam('keyword', searchTerm.trim());
    }
	const handleFileUploadChange = (event) => {
		const files = event.target.files;
		if (!files) return;
		const previews = Array.from(files).map(file => ({
			file,
			preview: URL.createObjectURL(file),
			name: file.name
		}));
		setUploadFiles(previews);
	};

	const handleUploadNameChange = (idx, value) => {
		setUploadFiles(prev =>
			prev.map((f, i) => i === idx ? { ...f, name: value } : f)
		);
	};
	const handleUpdateSecureChange = (idx, value) => {
		setUploadFiles(prev =>
			prev.map((f, i) => i === idx ? { ...f, secure: value } : f)
		);
	};

	const handleUploadSubmit = () => {
		const formData = new FormData();
		uploadFiles.forEach(f => {
			formData.append('files', f.file);
			formData.append('names', f.name);
			formData.append('secure', f.secure);
		});
		formData.append('category', uploadCategory);
		formData.append('uploadedBy', user?.name || 'Unknown');
		createNewMedia(formData);
		setShowUpload(false);
		setUploadFiles([]);
		setUploadCategory('uncategorized');
	};


	const handleDelete = (id) => {
		deleteMedia(id);
	};

	const handleBulkDelete = () => {
		if (selectedFiles.length === 0) return;
		const selectedIds = selectedFiles.map(f => f._id);
		deleteBulkMedia(selectedIds);
		setSelectedFiles([]);
	};

	const toggleFileSelection = (file) => {
		setSelectedFiles(prev => 
		prev.find(f => f._id === file._id)
			? prev.filter(f => f._id !== file._id)
			: [...prev, file]
		);
	};
	// Pagination controls
    const nextPage = () => {
		if (mediaPagination && page >= mediaPagination.totalPages) return;
        setPage(p => p + 1);
    };
    const previousPage = () => {
		if (page <= 1) return;
        setPage(p => p - 1);
    };

    const getFilterValue = (key) => {
		return searchParams.get(key) || '';
	};

	return (
		<div className="space-y-6">
			<div className="flex items-center justify-between">
				<h1 className="text-2xl font-bold text-gray-900">Media Library</h1>
				<div className="flex items-center space-x-3">
					{selectedFiles.length > 0 && hasPermission('delete') && (
						<button
							onClick={handleBulkDelete}
							className="bg-red-600 text-white px-4 py-2 rounded-md flex items-center hover:bg-red-700 transition-colors"
						>
							<Trash2 className="w-4 h-4 mr-2" />
							Delete ({selectedFiles.length})
						</button>
					)}
					{hasPermission('create') && (
						<button
							onClick={() => setShowUpload(true)}
							className="bg-blue-600 text-white px-4 py-2 rounded-md flex items-center hover:bg-blue-700 transition-colors"
						>
							<Upload className="w-4 h-4 mr-2" />
							Upload Files
						</button>
					)}
					<button
						onClick={() => refreshAllMedia(page, limit)}
						className="bg-gray-100 text-gray-700 px-4 py-2 rounded-md flex items-center hover:bg-gray-200 transition-colors border border-gray-300"
					>
						<RefreshCw className="w-4 h-4 mr-2" />
						Refresh
					</button>
				</div>
			</div>

			{/* Stats */}
			<div className="grid grid-cols-1 md:grid-cols-4 gap-4">
				{[
				{ label: 'Total Files', value: medias?.length, type: 'all' },
				{ label: 'Images', value: medias?.filter(f => f.type === 'image').length, type: 'image' },
				{ label: 'Videos', value: medias?.filter(f => f.type === 'video').length, type: 'video' },
				{ label: 'Documents', value: medias?.filter(f => f.type === 'document').length, type: 'document' },
				].map((stat, index) => (
					<div key={index} className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
						<div className="flex items-center">
							<div className="p-2 rounded-full bg-blue-100 mr-3">
								{getFileIcon(stat.type)}
							</div>
							<div>
								<p className="text-sm font-medium text-gray-600">{stat.label}</p>
								<p className="text-xl font-bold text-gray-900">{stat.value}</p>
							</div>
						</div>
					</div>
				))}
			</div>

			{/* Filters and View Toggle */}
			<div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
				<div className="flex flex-col sm:flex-row gap-4 flex-1">
					<form onSubmit={handleFindKeyword} className="relative">
						<Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
						<input
							type="text"
							placeholder="Search files..."
							value={searchTerm}
							onChange={(e) => setSearchTerm(e.target.value)}
							className="pl-10 pr-4 py-2 border border-gray-300 rounded-md w-full sm:w-64 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
						/>
					</form >
					
					<select
						value={getFilterValue('type')}
						onChange={(e) => handleToggleFilterParam('type', e.target.value)}
						className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
					>
						<option value="all">All Types</option>
						<option value="image">Images</option>
						<option value="video">Videos</option>
						<option value="document">Documents</option>
					</select>

					<select
						value={getFilterValue('category')}
						onChange={(e) => handleToggleFilterParam('category', e.target.value)}
						className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
					>
						{categories.map(category => (
							<option key={category} value={category}>
								{category === 'all' ? 'All Categories' : category.charAt(0).toUpperCase() + category.slice(1)}
							</option>
						))}
					</select>
				</div>

				<div className="flex items-center space-x-2">
					<button
						onClick={() => setViewMode('grid')}
						className={`p-2 rounded-md ${viewMode === 'grid' ? 'bg-blue-100 text-blue-600' : 'text-gray-400 hover:text-gray-600'}`}
					>
						<Grid className="w-4 h-4" />
					</button>
					<button
						onClick={() => setViewMode('list')}
						className={`p-2 rounded-md ${viewMode === 'list' ? 'bg-blue-100 text-blue-600' : 'text-gray-400 hover:text-gray-600'}`}
					>
						<List className="w-4 h-4" />
					</button>
				</div>
			</div>

			{/* Media Grid/List */}
			{viewMode === 'grid' ? (
				<div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
					{medias && medias.length > 0 && medias.map((file) => (
						<div
							key={file._id}
							className={`bg-white rounded-lg shadow-sm border-2 transition-all cursor-pointer ${
								selectedFiles.find(f => f._id === file._id) 
								? 'border-blue-500 bg-blue-50' 
								: 'border-gray-200 hover:border-gray-300'
							}`}
							onClick={() => toggleFileSelection(file)}
						>
							<div className="aspect-square p-4 flex items-center justify-center bg-gray-50 rounded-t-lg">
								{file.type === 'image' ? (
									<img
										src={file.url}
										alt={file.name}
										className="w-full h-full object-cover rounded"
									/>
								) : (
									<div className="text-gray-400">
										{getFileIcon(file.type)}
									</div>
								)}
							</div>
							<div className="p-3">
								<h3 className="text-sm font-medium text-gray-900 truncate" title={file.name}>
									{file.name}
								</h3>
								<p className="text-xs text-gray-500 mt-1">{formatBytes(file.size)}</p>
								<p className="text-xs text-gray-400 mt-1 capitalize">{file.category}</p>
							</div>
						</div>
					))}
				</div>
			) : (
				<div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
					<div className="overflow-x-auto">
						<table className="min-w-full divide-y divide-gray-200">
							<thead className="bg-gray-50">
								<tr>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
										<input
											type="checkbox"
											checked={selectedFiles.length === medias.length && medias.length > 0}
											onChange={(e) => {
												if (e.target.checked) {
													setSelectedFiles(medias);
												} else {
													setSelectedFiles([]);
												}
											}}
											className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
										/>
									</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
										File
									</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
										Type
									</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
										Size
									</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
										Category
									</th>
									<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
										Uploaded
									</th>
									<th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
										Actions
									</th>
								</tr>
							</thead>
							<tbody className="bg-white divide-y divide-gray-200">
								{medias && medias.length > 0 && medias.map((file) => (
									<tr key={file._id} className="hover:bg-gray-50">
										<td className="px-6 py-4 whitespace-nowrap">
											<input
												type="checkbox"
												checked={selectedFiles.find(f => f._id === file._id) !== undefined}
												onChange={() => toggleFileSelection(file)}
												className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
											/>
										</td>
										<td className="px-6 py-4 whitespace-nowrap">
											<div className="flex items-center">
												<div className="flex-shrink-0 h-10 w-10">
													{file.type === 'image' ? (
														<img
															className="h-10 w-10 rounded object-cover"
															src={file.url}
															alt={file.name}
														/>
													) : (
														<div className="h-10 w-10 rounded bg-gray-100 flex items-center justify-center">
															{getFileIcon(file.type)}
														</div>
													)}
												</div>
												<div className="ml-4">
													<div className="text-sm font-medium text-gray-900">{file.name}</div>
													<div className="text-sm text-gray-500">by {file.uploadedBy}</div>
												</div>
											</div>
										</td>
										<td className="px-6 py-4 whitespace-nowrap">
											<span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-gray-100 text-gray-800 capitalize">
												{file.type}
											</span>
										</td>
										<td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
											{formatBytes(file.size)}
										</td>
										<td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 capitalize">
											{file.category}
										</td>
										<td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
											{new Date(file.createdAt).toLocaleDateString()}
										</td>
										<td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
											<div className="flex items-center justify-end space-x-2">
												<button className="text-gray-400 hover:text-blue-600 transition-colors">
													<Eye className="w-4 h-4" />
												</button>
												<button className="text-gray-400 hover:text-green-600 transition-colors">
													<Download className="w-4 h-4" />
												</button>
													{hasPermission('delete') && (
													<button
														onClick={() => handleDelete(file._id)}
														className="text-gray-400 hover:text-red-600 transition-colors"
													>
														<Trash2 className="w-4 h-4" />
													</button>
												)}
											</div>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				</div>
			)}
			<div className="flex items-center justify-end gap-2 mt-6">
                <label className="text-sm text-gray-700">Items per page:</label>
                <select
                    value={limit}
                    onChange={(e) => {setLimit(Number(e.target.value)); setPage(1); }}
                    className="border rounded px-2 py-1 text-sm"
                >
                    {paginationOptions.map(opt => (
                        <option key={opt.label} value={opt.value}>{opt.label}</option>
                    ))}
                </select>
            </div>
			{mediaPagination && mediaPagination.totalPages > 1 && (
				<div className="flex justify-center items-center gap-2 mt-6">
					<button
						className="px-3 py-1 rounded border bg-gray-100 text-gray-600 disabled:opacity-50"
						onClick={previousPage}
						disabled={mediaPagination.page === 1}
					>
						Prev
					</button>
					<span className="px-3 py-1 text-gray-700 font-semibold">
						Page {mediaPagination.page} of {mediaPagination.totalPages}
					</span>
					<button
						className="px-3 py-1 rounded border bg-gray-100 text-gray-600 disabled:opacity-50"
						onClick={nextPage}
						disabled={mediaPagination.page === mediaPagination.totalPages}
					>
						Next
					</button>
				</div>
			)}

			{/* Upload Modal */}
			{showUpload && (
				<div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center p-4 z-50">
					<div className="bg-white rounded-lg shadow-xl max-w-md w-full">
						<div className="p-6">
							<h2 className="text-xl font-semibold text-gray-900 mb-4">Upload Files</h2>
							<div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
								<Upload className="mx-auto h-12 w-12 text-gray-400" />
								<div className="mt-4">
									<label htmlFor="file-upload" className="cursor-pointer">
										<span className="mt-2 block text-sm font-medium text-gray-900">
											Drop files here or click to upload
										</span>
										<input
											id="file-upload"
											name="file-upload"
											type="file"
											multiple
											className="sr-only"
											onChange={handleFileUploadChange}
											accept="image/*,video/*,.pdf,.doc,.docx,.txt"
										/>
									</label>
									<p className="mt-1 text-xs text-gray-500">
										PNG, JPG, GIF, MP4, PDF up to 10MB
									</p>
								</div>

								{/* Category select for uploads */}
								<div className="mt-4 text-left">
									<label className="block text-sm font-medium text-gray-700 mb-1">
										Category
									</label>
									<select
										value={uploadCategory}
										onChange={(e) => setUploadCategory(e.target.value)}
										className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
									>
										{uploadCategories.map(cat => (
											<option key={cat} value={cat}>
												{cat === 'uncategorized' ? 'Uncategorized' : cat.charAt(0).toUpperCase() + cat.slice(1)}
											</option>
										))}
									</select>
								</div>

								{uploadFiles.length > 0 && (
									<div className="mt-6 space-y-4">
										{uploadFiles.map((f, idx) => (
											<div key={idx} className="flex items-center gap-3">
												<img
													src={f.preview}
													alt={f.name}
													className="w-16 h-16 object-cover rounded border"
												/>
												<input
													type="text"
													value={f.name}
													onChange={e => handleUploadNameChange(idx, e.target.value)}
													className="px-3 py-2 border border-gray-300 rounded-md flex-1"
													placeholder="File name"
												/>
												<input
													type="checkbox"
													checked={f.secure || false}
													onChange={e => handleUpdateSecureChange(idx, e.target.checked)}
													className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
													aria-label="Mark as secure"
												/>
											</div>
										))}
									</div>
								)}
							</div>
							<div className="flex justify-end space-x-3 mt-6">
								<button
									onClick={() => {
										setShowUpload(false);
										setUploadFiles([]);
										setUploadCategory('uncategorized');
									}}
									className="px-4 py-2 text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors"
								>
									Cancel
								</button>
								{uploadFiles.length > 0 && (
									<button
										onClick={handleUploadSubmit}
										className="px-4 py-2 text-white bg-blue-600 rounded-md hover:bg-blue-700 transition-colors"
									>
										Upload
									</button>
								)}
							</div>
						</div>
					</div>
				</div>
			)}
		</div>
	);
}