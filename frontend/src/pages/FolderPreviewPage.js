import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  ArrowLeft,
  FolderOpen,
  File as FileIcon,
  Image,
  Video,
  Music,
  FileText,
  Archive,
  Code,
  Download,
  Share2,
  Eye,
  Search,
  ChevronRight,
  ChevronDown,
  Grid,
  List,
  Filter,
  MoreVertical,
  Calendar,
  HardDrive,
  Users,
  Clock,
  ExternalLink
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { formatBytes } from '../utils/fileUtils';


export const FolderPreviewPage = () => {
	const { folderId } = useParams();
	const navigate = useNavigate();
	const [folder, setFolder] = useState(null);
	const [viewMode, setViewMode] = useState('tree');
	const [searchQuery, setSearchQuery] = useState('');
	const [selectedPath, setSelectedPath] = useState('');
	const [expandedNodes, setExpandedNodes] = useState(new Set());
	const [loading, setLoading] = useState(true);

	// Mock data for folder structure
	useEffect(() => {
		const loadFolderStructure = async () => {
		setLoading(true);
		
		// Simulate API call delay
		await new Promise(resolve => setTimeout(resolve, 1000));

		// Mock folder structure data
		const mockFolder = {
			id: folderId || 'folder1',
			name: 'Project Alpha Documents',
			totalFiles: 127,
			totalSize: 45600000,
			uploadedAt: '2024-02-20T10:30:00Z',
			status: 'completed',
			description: 'Complete project documentation and assets',
			tags: ['project', 'documents', 'work'],
			downloadCount: 12,
			shareCount: 3,
			lastAccessed: '2024-02-21T14:20:00Z',
			stats: {
			images: 45,
			videos: 12,
			documents: 38,
			audio: 8,
			archives: 5,
			code: 15,
			other: 4
			},
			tree: [
			{
				id: 'root_docs',
				name: 'Documentation',
				path: 'Documentation',
				type: 'folder',
				isExpanded: true,
				createdAt: '2024-02-20T10:30:00Z',
				modifiedAt: '2024-02-20T15:45:00Z',
				children: [
				{
					id: 'api_docs',
					name: 'API Documentation',
					path: 'Documentation/API Documentation',
					type: 'folder',
					isExpanded: false,
					createdAt: '2024-02-20T10:30:00Z',
					modifiedAt: '2024-02-20T12:15:00Z',
					children: [
					{
						id: 'api_spec',
						name: 'api-specification.pdf',
						path: 'Documentation/API Documentation/api-specification.pdf',
						type: 'file',
						size: 2500000,
						mimeType: 'application/pdf',
						createdAt: '2024-02-20T10:30:00Z',
						modifiedAt: '2024-02-20T11:00:00Z',
						thumbnail: 'https://images.pexels.com/photos/1181467/pexels-photo-1181467.jpeg?auto=compress&cs=tinysrgb&w=150&h=150&dpr=1'
					},
					{
						id: 'endpoints',
						name: 'endpoints-guide.md',
						path: 'Documentation/API Documentation/endpoints-guide.md',
						type: 'file',
						size: 45000,
						mimeType: 'text/markdown',
						createdAt: '2024-02-20T10:45:00Z',
						modifiedAt: '2024-02-20T11:30:00Z'
					}
					]
				},
				{
					id: 'user_manual',
					name: 'user-manual.pdf',
					path: 'Documentation/user-manual.pdf',
					type: 'file',
					size: 3200000,
					mimeType: 'application/pdf',
					createdAt: '2024-02-20T10:30:00Z',
					modifiedAt: '2024-02-20T14:20:00Z',
					thumbnail: 'https://images.pexels.com/photos/1181263/pexels-photo-1181263.jpeg?auto=compress&cs=tinysrgb&w=150&h=150&dpr=1'
				},
				{
					id: 'readme',
					name: 'README.md',
					path: 'Documentation/README.md',
					type: 'file',
					size: 12000,
					mimeType: 'text/markdown',
					createdAt: '2024-02-20T10:30:00Z',
					modifiedAt: '2024-02-20T15:45:00Z'
				}
				]
			},
			{
				id: 'root_assets',
				name: 'Assets',
				path: 'Assets',
				type: 'folder',
				isExpanded: true,
				createdAt: '2024-02-20T10:30:00Z',
				modifiedAt: '2024-02-20T16:30:00Z',
				children: [
				{
					id: 'images_folder',
					name: 'Images',
					path: 'Assets/Images',
					type: 'folder',
					isExpanded: false,
					createdAt: '2024-02-20T10:30:00Z',
					modifiedAt: '2024-02-20T13:15:00Z',
					children: [
					{
						id: 'logo_png',
						name: 'logo.png',
						path: 'Assets/Images/logo.png',
						type: 'file',
						size: 125000,
						mimeType: 'image/png',
						createdAt: '2024-02-20T10:30:00Z',
						modifiedAt: '2024-02-20T10:30:00Z',
						thumbnail: 'https://images.pexels.com/photos/196644/pexels-photo-196644.jpeg?auto=compress&cs=tinysrgb&w=150&h=150&dpr=1'
					},
					{
						id: 'banner_jpg',
						name: 'banner.jpg',
						path: 'Assets/Images/banner.jpg',
						type: 'file',
						size: 890000,
						mimeType: 'image/jpeg',
						createdAt: '2024-02-20T11:00:00Z',
						modifiedAt: '2024-02-20T11:00:00Z',
						thumbnail: 'https://images.pexels.com/photos/1181354/pexels-photo-1181354.jpeg?auto=compress&cs=tinysrgb&w=150&h=150&dpr=1'
					}
					]
				},
				{
					id: 'videos_folder',
					name: 'Videos',
					path: 'Assets/Videos',
					type: 'folder',
					isExpanded: false,
					createdAt: '2024-02-20T10:30:00Z',
					modifiedAt: '2024-02-20T14:45:00Z',
					children: [
					{
						id: 'demo_video',
						name: 'demo-video.mp4',
						path: 'Assets/Videos/demo-video.mp4',
						type: 'file',
						size: 15600000,
						mimeType: 'video/mp4',
						createdAt: '2024-02-20T12:00:00Z',
						modifiedAt: '2024-02-20T12:00:00Z',
						thumbnail: 'https://images.pexels.com/photos/1181406/pexels-photo-1181406.jpeg?auto=compress&cs=tinysrgb&w=150&h=150&dpr=1'
					}
					]
				}
				]
			},
			{
				id: 'root_source',
				name: 'Source Code',
				path: 'Source Code',
				type: 'folder',
				isExpanded: false,
				createdAt: '2024-02-20T10:30:00Z',
				modifiedAt: '2024-02-20T17:20:00Z',
				children: [
				{
					id: 'src_folder',
					name: 'src',
					path: 'Source Code/src',
					type: 'folder',
					isExpanded: false,
					createdAt: '2024-02-20T10:30:00Z',
					modifiedAt: '2024-02-20T16:45:00Z',
					children: [
					{
						id: 'main_js',
						name: 'main.js',
						path: 'Source Code/src/main.js',
						type: 'file',
						size: 25000,
						mimeType: 'application/javascript',
						createdAt: '2024-02-20T10:30:00Z',
						modifiedAt: '2024-02-20T16:45:00Z'
					},
					{
						id: 'utils_js',
						name: 'utils.js',
						path: 'Source Code/src/utils.js',
						type: 'file',
						size: 18000,
						mimeType: 'application/javascript',
						createdAt: '2024-02-20T11:15:00Z',
						modifiedAt: '2024-02-20T15:30:00Z'
					}
					]
				},
				{
					id: 'package_json',
					name: 'package.json',
					path: 'Source Code/package.json',
					type: 'file',
					size: 3500,
					mimeType: 'application/json',
					createdAt: '2024-02-20T10:30:00Z',
					modifiedAt: '2024-02-20T17:20:00Z'
				}
				]
			}
			]
		};

		setFolder(mockFolder);
		
		// Initialize expanded nodes
		const initialExpanded = new Set();
		const addExpandedNodes = (nodes) => {
			nodes.forEach(node => {
			if (node.isExpanded) {
				initialExpanded.add(node.id);
			}
			if (node.children) {
				addExpandedNodes(node.children);
			}
			});
		};
		addExpandedNodes(mockFolder.tree);
		setExpandedNodes(initialExpanded);
		
		setLoading(false);
		};

		if (folderId) {
		loadFolderStructure();
		}
	}, [folderId]);

	const getFileIcon = (mimeType, type) => {
		if (type === 'folder') return FolderOpen;
		if (!mimeType) return FileIcon;
		
		if (mimeType.startsWith('image/')) return Image;
		if (mimeType.startsWith('video/')) return Video;
		if (mimeType.startsWith('audio/')) return Music;
		if (mimeType === 'application/pdf') return FileText;
		if (mimeType.includes('zip') || mimeType.includes('archive')) return Archive;
		if (mimeType.includes('javascript') || mimeType.includes('json') || mimeType.includes('markdown')) return Code;
		
		return FileIcon;
	};

	const toggleNodeExpansion = (nodeId) => {
		setExpandedNodes(prev => {
		const newSet = new Set(prev);
		if (newSet.has(nodeId)) {
			newSet.delete(nodeId);
		} else {
			newSet.add(nodeId);
		}
		return newSet;
		});
	};

	const selectNode = (path) => {
		setSelectedPath(path);
	};

	const renderTreeNode = (node, depth = 0) => {
		const isExpanded = expandedNodes.has(node.id);
		const isSelected = selectedPath === node.path;
		const Icon = getFileIcon(node.mimeType, node.type);

		return (
			<div key={node.id}>
				<div
				className={`flex items-center py-1 px-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded cursor-pointer ${
					isSelected ? 'bg-primary-100 dark:bg-primary-900/20' : ''
				}`}
				style={{ marginLeft: `${depth * 20}px` }}
				onClick={() => selectNode(node.path)}
				>
					{node.type === 'folder' ? (
						<button
							onClick={(e) => {
								e.stopPropagation();
								toggleNodeExpansion(node.id);
							}}
							className="mr-1 p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded"
						>
							{isExpanded ? (
								<ChevronDown className="h-4 w-4 text-gray-400" />
							) : (
								<ChevronRight className="h-4 w-4 text-gray-400" />
							)}
						</button>
					) : (
						<div className="w-6 mr-1" />
					)}
					
					<Icon className={`h-4 w-4 mr-2 ${
						node.type === 'folder' ? 'text-blue-500' : 'text-gray-500'
					}`} />
					
					<div className="flex-1 min-w-0">
						<span className="text-sm text-gray-900 dark:text-white truncate">
							{node.name}
						</span>
						{node.type === 'file' && node.size && (
							<span className="text-xs text-gray-500 ml-2">
								({formatBytes(node.size)})
							</span>
						)}
					</div>

					{node.type === 'file' && (
						<div className="flex items-center space-x-1 ml-2">
						<Button
								variant="ghost"
								size="sm"
								onClick={(e) => {
								e.stopPropagation();
								// Handle preview
								}}
							>
								<Eye className="h-3 w-3" />
							</Button>
							<Button
								variant="ghost"
								size="sm"
								onClick={(e) => {
								e.stopPropagation();
								// Handle download
								}}
							>
								<Download className="h-3 w-3" />
							</Button>
						</div>
					)}
				</div>
				
				{node.type === 'folder' && isExpanded && node.children && (
					<div>
						{node.children.map(child => renderTreeNode(child, depth + 1))}
					</div>
				)}
			</div>
		);
	};

	const flattenTree = (nodes) => {
		const result = [];
		const traverse = (nodeList) => {
			nodeList.forEach(node => {
				result.push(node);
				if (node.children) {
					traverse(node.children);
				}
			});
		};
		traverse(nodes);
		return result;
	};

	const filteredNodes = React.useMemo(() => {
		if (!folder) return [];
		const allNodes = flattenTree(folder.tree);
		return searchQuery
		? allNodes.filter(node => 
			node.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
				node.path.toLowerCase().includes(searchQuery.toLowerCase())
			)
		: allNodes;
	}, [folder, searchQuery]);

	if (loading) {
		return (
			<div className="flex items-center justify-center min-h-screen">
				<div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-600"></div>
			</div>
		);
	}

	if (!folder) {
		return (
			<div className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
				<h1 className="text-3xl font-extrabold text-gray-900 dark:text-white">Folder Not Found</h1>
				<p className="mt-4 text-xl text-gray-600 dark:text-gray-300">
					The requested folder could not be found.
				</p>
				<div className="mt-8">
					<Button onClick={() => navigate('/folder-history')}>
						Back to Folders
					</Button>
				</div>
			</div>
		);
	}

	return (
		<div className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
			{/* Header */}
			<div className="mb-8">
				<div className="flex items-center mb-4">
					<Button
						variant="ghost"
						onClick={() => navigate('/folder-history')}
						leftIcon={<ArrowLeft className="h-5 w-5" />}
					>
						Back to Folders
					</Button>
				</div>
				
				<div className="md:flex md:items-start md:justify-between">
				<div className="flex-1">
					<h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
					{folder.name}
					</h1>
					<p className="text-lg text-gray-600 dark:text-gray-400 mb-4">
					{folder.description}
					</p>
					
					{/* Stats */}
					<div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
					<div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
						<div className="flex items-center">
						<FileText className="h-5 w-5 text-primary-600 mr-2" />
						<div>
							<p className="text-sm text-gray-600 dark:text-gray-400">Total Files</p>
							<p className="text-lg font-semibold text-gray-900 dark:text-white">
							{folder.totalFiles}
							</p>
						</div>
						</div>
					</div>
					
					<div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
						<div className="flex items-center">
						<HardDrive className="h-5 w-5 text-primary-600 mr-2" />
						<div>
							<p className="text-sm text-gray-600 dark:text-gray-400">Total Size</p>
							<p className="text-lg font-semibold text-gray-900 dark:text-white">
							{formatBytes(folder.totalSize)}
							</p>
						</div>
						</div>
					</div>
					
					<div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
						<div className="flex items-center">
						<Download className="h-5 w-5 text-primary-600 mr-2" />
						<div>
							<p className="text-sm text-gray-600 dark:text-gray-400">Downloads</p>
							<p className="text-lg font-semibold text-gray-900 dark:text-white">
							{folder.downloadCount}
							</p>
						</div>
						</div>
					</div>
					
					<div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
						<div className="flex items-center">
						<Share2 className="h-5 w-5 text-primary-600 mr-2" />
						<div>
							<p className="text-sm text-gray-600 dark:text-gray-400">Shares</p>
							<p className="text-lg font-semibold text-gray-900 dark:text-white">
							{folder.shareCount}
							</p>
						</div>
						</div>
					</div>
					</div>
				</div>
				
				<div className="mt-4 md:mt-0 md:ml-6">
					<div className="flex space-x-2">
					<Button
						leftIcon={<Download className="h-5 w-5" />}
					>
						Download All
					</Button>
					<Button
						variant="outline"
						leftIcon={<Share2 className="h-5 w-5" />}
					>
						Share Folder
					</Button>
					<Button
						variant="ghost"
						leftIcon={<ExternalLink className="h-5 w-5" />}
					>
						Open Original
					</Button>
					</div>
				</div>
				</div>
			</div>

			{/* File Type Statistics */}
			<Card className="mb-8">
				<CardHeader>
					<CardTitle>File Type Distribution</CardTitle>
				</CardHeader>
				<CardContent>
					<div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
						{Object.entries(folder.stats).map(([type, count]) => {
							const icons = {
								images: Image,
								videos: Video,
								documents: FileText,
								audio: Music,
								archives: Archive,
								code: Code,
								other: FileIcon
							};
							const Icon = icons[type];
							
							return (
								<div key={type} className="text-center">
									<div className="flex items-center justify-center mb-2">
										<Icon className="h-6 w-6 text-primary-600" />
									</div>
									<p className="text-sm font-medium text-gray-900 dark:text-white capitalize">
										{type}
									</p>
									<p className="text-lg font-bold text-primary-600">
										{count}
									</p>
								</div>
							);
						})}
					</div>
				</CardContent>
			</Card>

			{/* Controls */}
			<Card className="mb-8">
				<CardContent className="p-6">
					<div className="flex flex-col lg:flex-row gap-4">
						<div className="flex-1">
							<Input
								type="text"
								placeholder="Search files and folders..."
								value={searchQuery}
								onChange={(e) => setSearchQuery(e.target.value)}
								leftIcon={<Search className="h-5 w-5" />}
								fullWidth
							/>
						</div>
						
						<div className="flex gap-2">
							<Button
								variant={viewMode === 'tree' ? 'primary' : 'outline'}
								onClick={() => setViewMode('tree')}
								leftIcon={<FolderOpen className="h-5 w-5" />}
							>
								Tree
							</Button>
							<Button
								variant={viewMode === 'grid' ? 'primary' : 'outline'}
								onClick={() => setViewMode('grid')}
								leftIcon={<Grid className="h-5 w-5" />}
							>
								Grid
							</Button>
							<Button
								variant={viewMode === 'list' ? 'primary' : 'outline'}
								onClick={() => setViewMode('list')}
								leftIcon={<List className="h-5 w-5" />}
							>
								List
							</Button>
						</div>
					</div>
				</CardContent>
			</Card>

			{/* Content Display */}
			<div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
				{/* Main Content */}
				<div className="lg:col-span-3">
					<Card>
						<CardHeader>
							<CardTitle>
								{viewMode === 'tree' ? 'Folder Structure' : 
								searchQuery ? `Search Results (${filteredNodes.length})` : 
								'All Files'}
							</CardTitle>
						</CardHeader>
						<CardContent>
							{viewMode === 'tree' ? (
								<div className="max-h-96 overflow-y-auto">
									{folder.tree.map(node => renderTreeNode(node))}
								</div>
							) : viewMode === 'grid' ? (
								<div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
									{filteredNodes.map((node, index) => {
										const Icon = getFileIcon(node.mimeType, node.type);
										return (
										<motion.div
											key={node.id}
											initial={{ opacity: 0, scale: 0.9 }}
											animate={{ opacity: 1, scale: 1 }}
											transition={{ delay: index * 0.05 }}
											className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer"
											onClick={() => selectNode(node.path)}
										>
											<div className="text-center">
											{node.thumbnail ? (
												<img
												src={node.thumbnail}
												alt={node.name}
												className="w-16 h-16 object-cover rounded mx-auto mb-2"
												/>
											) : (
												<Icon className={`h-16 w-16 mx-auto mb-2 ${
												node.type === 'folder' ? 'text-blue-500' : 'text-gray-500'
												}`} />
											)}
											<p className="text-sm font-medium text-gray-900 dark:text-white truncate">
												{node.name}
											</p>
											{node.size && (
												<p className="text-xs text-gray-500 mt-1">
												{formatBytes(node.size)}
												</p>
											)}
											</div>
										</motion.div>
										);
									})}
								</div>
							) : (
								<div className="space-y-2">
									{filteredNodes.map((node, index) => {
										const Icon = getFileIcon(node.mimeType, node.type);
										return (
											<motion.div
												key={node.id}
												initial={{ opacity: 0, x: -20 }}
												animate={{ opacity: 1, x: 0 }}
												transition={{ delay: index * 0.02 }}
												className="flex items-center p-3 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-lg cursor-pointer"
												onClick={() => selectNode(node.path)}
											>
												<Icon className={`h-5 w-5 mr-3 ${
													node.type === 'folder' ? 'text-blue-500' : 'text-gray-500'
												}`} />
												<div className="flex-1 min-w-0">
													<p className="text-sm font-medium text-gray-900 dark:text-white truncate">
														{node.name}
													</p>
													<p className="text-xs text-gray-500 truncate">
														{node.path}
													</p>
												</div>
												{node.size && (
													<span className="text-sm text-gray-500 mr-4">
														{formatBytes(node.size)}
													</span>
												)}
												<div className="flex space-x-1">
													<Button variant="ghost" size="sm">
														<Eye className="h-4 w-4" />
													</Button>
													<Button variant="ghost" size="sm">
														<Download className="h-4 w-4" />
													</Button>
												</div>
											</motion.div>
										);
									})}
								</div>
							)}
						</CardContent>
					</Card>
				</div>

				{/* Sidebar */}
				<div className="space-y-6">
					{/* Selected File Info */}
					{selectedPath && (
						<Card>
							<CardHeader>
								<CardTitle>File Details</CardTitle>
							</CardHeader>
							<CardContent>
								<div className="space-y-3">
								<div>
									<p className="text-sm font-medium text-gray-500 dark:text-gray-400">Path</p>
									<p className="text-sm text-gray-900 dark:text-white break-all">
										{selectedPath}
									</p>
								</div>
								{/* Add more file details here */}
								</div>
							</CardContent>
						</Card>
					)}

					{/* Folder Info */}
					<Card>
						<CardHeader>
							<CardTitle>Folder Info</CardTitle>
						</CardHeader>
						<CardContent>
							<div className="space-y-3 text-sm">
								<div className="flex items-center">
									<Calendar className="h-4 w-4 mr-2 text-gray-400" />
									<div>
										<p className="text-gray-500 dark:text-gray-400">Uploaded</p>
										<p className="text-gray-900 dark:text-white">
											{new Date(folder.uploadedAt).toLocaleDateString()}
										</p>
									</div>
								</div>
								<div className="flex items-center">
									<Clock className="h-4 w-4 mr-2 text-gray-400" />
									<div>
										<p className="text-gray-500 dark:text-gray-400">Last Accessed</p>
										<p className="text-gray-900 dark:text-white">
										{new Date(folder.lastAccessed).toLocaleDateString()}
										</p>
									</div>
								</div>
							</div>
							
							{folder.tags.length > 0 && (
								<div className="mt-4">
									<p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">Tags</p>
									<div className="flex flex-wrap gap-1">
										{folder.tags.map((tag, index) => (
											<span
												key={index}
												className="px-2 py-1 bg-primary-100 dark:bg-primary-900 text-primary-800 dark:text-primary-200 text-xs rounded-full"
											>
												{tag}
											</span>
										))}
									</div>
								</div>
							)}
						</CardContent>
					</Card>
				</div>
			</div>
		</div>
	);
};