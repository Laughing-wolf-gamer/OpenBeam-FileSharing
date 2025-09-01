import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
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
import { useDispatch, useSelector } from 'react-redux';
import { fetchFolderById } from '../store-slice/upload-slice';
import { BASE_URL, CLIENT_URL } from '../config';
import axios from 'axios';
import logger from '../utils/logger.utils';
import LoadingSpinner from '../components/overlays/LoadingSpinner';
import { LazyLoadImage } from 'react-lazy-load-image-component';
import 'react-lazy-load-image-component/src/effects/blur.css';
import { useToast } from '../contexts/ToastingContext';
import SEOManager from '../hooks/SEOManager';
import { useExpirationCountdown } from '../hooks/useExpirationCountdown';

export const FolderPreviewPage = () => {
	const { folderId } = useParams();
	const { toast } = useToast();
	const{
		isLoading,
		selectedFolderTree,
	} = useSelector(state=> state.uploads)
	const dispatch = useDispatch();
	const location = useLocation();
	const navigate = useNavigate();

	const [password, setPassword] = useState('');
	const [passwordError, setPasswordError] = useState('');
	const [isUnlocked, setIsUnlocked] = useState(false);

	const [unlockTime, setUnlockTime] = useState(null);
	const [unlockCountdown, setUnlockCountdown] = useState('');

	const [viewMode, setViewMode] = useState('tree');
	const [searchQuery, setSearchQuery] = useState('');
	const [selectedPath, setSelectedPath] = useState('');
	const [expandedNodes, setExpandedNodes] = useState(new Set());

	const from = location.state?.from?.pathname || '/folder-upload';
	const expirationText = useExpirationCountdown(selectedFolderTree?.expiresAt);
	/* useEffect(()=>{
		if(selectedFolderTree){

			const now = new Date();
			const expiry = new Date(selectedFolderTree.expiresAt);
			const diffTime = Math.abs(expiry.getTime() - now.getTime());
			const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

			if (diffDays > 1) {
				setExpirationText(`Expires in ${diffDays} days`);
			} else {
				const diffHours = Math.ceil(diffTime / (1000 * 60 * 60));
				if (diffHours > 1) {
					setExpirationText(`Expires in ${diffHours} hours`);
				} else {
					const diffMinutes = Math.ceil(diffTime / (1000 * 60));
					setExpirationText(`Expires in ${diffMinutes} minutes`);
				}
			}
		}
	},[selectedFolderTree]) */
	useEffect(() => {
        if (selectedFolderTree?.isLocked && selectedFolderTree?.unlockTime) {
            const unlockDate = new Date(selectedFolderTree.unlockTime);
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
    }, [selectedFolderTree]);
	/* useEffect(() => {
		if (!selectedFolderTree?.expiresAt) return;

		const updateCountdown = () => {
			const now = new Date();
			const expiry = new Date(selectedFolderTree.expiresAt);
			const diffMs = expiry - now;

			if (diffMs <= 0) {
				setExpirationText("Expired");
				// dispatch(tryDownloadFile(id));
				navigate(from,{replace:true});
				return;
			}

			const totalSeconds = Math.floor(diffMs / 1000);
			const days = Math.floor(totalSeconds / (60 * 60 * 24));
			const hours = Math.floor((totalSeconds % (60 * 60 * 24)) / (60 * 60));
			const minutes = Math.floor((totalSeconds % (60 * 60)) / 60);
			const seconds = totalSeconds % 60;

			let text = "Expires in ";
			if (days > 0) text += `${days} day${days > 1 ? 's' : ''} `;
			if (hours > 0 || days > 0) text += `${hours} hour${hours !== 1 ? 's' : ''} `;
			if (minutes > 0 || hours > 0 || days > 0) text += `${minutes} minute${minutes !== 1 ? 's' : ''} `;
			text += `${seconds} second${seconds !== 1 ? 's' : ''}`;

			setExpirationText(text.trim());
		};

		updateCountdown(); // Run immediately on mount
		const interval = setInterval(updateCountdown, 1000);

		return () => clearInterval(interval);
	}, [selectedFolderTree?.expiresAt]); */
	logger.log("Expiration Text: ",selectedFolderTree?.expiresAt,expirationText);
	useEffect(()=>{
		if(!folderId){
			navigate(from,{replace:true});
		}else{
			dispatch(fetchFolderById(folderId));
		}
	},[folderId]);
	useEffect(()=>{
		if(selectedFolderTree){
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
			addExpandedNodes(selectedFolderTree.tree);
			setExpandedNodes(initialExpanded);
		}
	},[selectedFolderTree])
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
	const copyToClipboard = (text) => {
		navigator.clipboard.writeText(text).then(() => {
			logger.info('Copied to clipboard');
			toast("success", "Text copied to clipboard");
		}).catch(err => {
			logger.error('Failed to copy: ', err);
		});
	};
	
	const handleDownloadAll = async () => {
    const getFileIds = (nodes) => {
        let ids = [];
        for (const node of nodes) {
            if (node.type === 'file') {
                ids.push(node.id);
            } else if (node.children) {
                ids = [...ids, ...getFileIds(node.children)];
            }
        }
        return ids;
    };

    const fileIds = getFileIds(selectedFolderTree.tree);
    if (fileIds.length === 0) return;

    const chunkSize = 50; // Number of files per chunk
    const totalChunks = Math.ceil(fileIds.length / chunkSize);

    for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
        const chunkFileIds = fileIds.slice(chunkIndex * chunkSize, (chunkIndex + 1) * chunkSize);
        try {
            const res = await fetch(`${BASE_URL}/downloads/folders/download-all`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ fileIds: chunkFileIds, chunkIndex, chunkSize }),
            });
            if (!res.ok) throw new Error('Network response was not ok');
            const blob = await res.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `files_chunk_${chunkIndex + 1}.zip`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => window.URL.revokeObjectURL(url), 5000);
        } catch (err) {
            logger.error(`Download failed for chunk ${chunkIndex + 1}`, err);
        }
    }
};
	const handleDownFileByFolderId = async (fileId) => {
		try {
			const res = await axios.get(
				`${BASE_URL}/downloads/folders/download-by-id/${folderId}/${fileId}`,
				{ responseType: 'blob' }
			);

			// Get filename from headers or fallback
			const contentDisposition = res.headers['content-disposition'];
			let filename = 'downloaded_file';
			if (contentDisposition) {
				const match = contentDisposition.match(/filename="?([^"]+)"?/);
				if (match?.[1]) filename = match[1];
			}

			// Create Blob and download
			const blob = new Blob([res.data], {
				type: res.headers['content-type'] || 'application/octet-stream'
			});
			const url = window.URL.createObjectURL(blob);

			const a = document.createElement('a');
			a.href = url;
			a.download = filename;
			document.body.appendChild(a);
			a.click();
			a.remove();

			setTimeout(() => window.URL.revokeObjectURL(url), 5000);
		} catch (err) {
			logger.error('Download failed:', err);
		}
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
									handleDownFileByFolderId(node.id)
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
		if (!selectedFolderTree) return [];
		const allNodes = flattenTree(selectedFolderTree.tree);
		return searchQuery
		? allNodes.filter(node => 
			node.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
				node.path.toLowerCase().includes(searchQuery.toLowerCase())
			)
		: allNodes;
	}, [selectedFolderTree, searchQuery]);

	
	if (isLoading) {
		return <LoadingSpinner/>
	}

	if (!selectedFolderTree) {
		return (
			<div className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
				<h1 className="text-3xl font-extrabold text-gray-900 dark:text-white">Folder Not Found</h1>
				<p className="mt-4 text-xl text-gray-600 dark:text-gray-300">
					The requested folder could not be found.
				</p>
				<div className="mt-8">
					<Button onClick={() => navigate(from,{replace:true})}>
						Back
					</Button>
				</div>
			</div>
		);
	}

	return (
		<div className='bg-gray-50 dark:bg-gray-900'>
			<SEOManager
				title={`${selectedFolderTree?.name || "Folder Preview"} – Openbeam`}
				description={selectedFolderTree?.notes || "Preview and manage uploaded folders securely with Openbeam. Organize files, control access, and share folders with end-to-end encryption."}
				keywords="folder preview, uploaded folders, secure folder sharing, encrypted file management, Openbeam, file organization"
				canonical={`${CLIENT_URL}/folder-preview/${selectedFolderTree?.folderId}`}
			/>

			<div className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				{/* Header */}
				<div className="mb-8">
					<div className="flex items-center mb-4">
						<Button
							variant="ghost"
							onClick={() => navigate(from,{replace:true})}
							leftIcon={<ArrowLeft className="h-5 w-5" />}
						>
							Back
						</Button>
					</div>
					
					<div className="md:flex md:items-start md:justify-between">
						<div className="flex-1">
							<h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
								{selectedFolderTree?.name}
							</h1>
							<p className="text-lg text-gray-600 dark:text-gray-400 mb-4">
								{selectedFolderTree?.notes}
							</p>
							
							{/* Stats */}
							<div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
								<div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
									<div className="flex items-center">
										<FileText className="h-5 w-5 text-primary-600 mr-2" />
										<div>
											<p className="text-sm text-gray-600 dark:text-gray-400">Total Files</p>
											<p className="text-lg font-semibold text-gray-900 dark:text-white">
												{selectedFolderTree?.filesCount}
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
												{formatBytes(selectedFolderTree?.totalFolderSize || 0)}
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
												{selectedFolderTree.downloadCount ?? 0}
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
												{selectedFolderTree.shareCount ?? 0}
											</p>
										</div>
									</div>
								</div>
							</div>
						</div>
						
						<div className="mt-4 md:mt-0 md:ml-6">
							<div className="flex space-x-2">
								<Button
									onClick={handleDownloadAll}
									leftIcon={<Download className="h-5 w-5" />}
								>
									Download All
								</Button>
								<Button
									onClick ={()=> copyToClipboard(`${window.location.origin}/folder-preview/${selectedFolderTree.folderId}`)}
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
							{Object.entries(selectedFolderTree.stats).map(([type, count]) => {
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
										{selectedFolderTree?.tree.map(node => renderTreeNode(node))}
									</div>
								) : viewMode === 'grid' ? (
									<div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
										{filteredNodes.map((node, index) => {
											const Icon = getFileIcon(node.mimeType, node.type);
											return (
												<motion.div
													key={index}
													initial={{ opacity: 0, scale: 0.9 }}
													animate={{ opacity: 1, scale: 1 }}
													transition={{ delay: index * 0.05 }}
													className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer"
													onClick={() => selectNode(node.path)}
												>
													<div className="text-center">
														{node.thumbnail ? (
															<LazyLoadImage
																src={node.thumbnail}
																alt={node.name}
																className="w-16 h-16 object-cover rounded mx-auto mb-2"
																effect='blur'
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
													key={index}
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
												{new Date(selectedFolderTree.createdAt).toLocaleDateString()}
											</p>
										</div>
									</div>
									<div className="flex items-center">
										<Clock className="h-4 w-4 mr-2 text-gray-400" />
										<div>
											<p className="text-gray-500 dark:text-gray-400">Last Accessed</p>
											<p className="text-gray-900 dark:text-white">
												{new Date(selectedFolderTree.updatedAt).toLocaleDateString()}
											</p>
										</div>
									</div>
									{/* Expiration Timer */}
									{selectedFolderTree?.expiresAt && (
										<div className="flex items-center">
											<Clock className="h-4 w-4 mr-2 text-yellow-500" />
											<div>
												<p className="text-gray-500 dark:text-gray-400">Expires</p>
												<p className="text-gray-900 dark:text-white font-semibold">
													{expirationText}
												</p>
											</div>
										</div>
									)}
									{/* Unlock Timer */}
									{selectedFolderTree?.isLocked && selectedFolderTree?.unlockTime && (
										<div className="flex items-center">
											<Clock className="h-4 w-4 mr-2 text-green-500" />
											<div>
												<p className="text-gray-500 dark:text-gray-400">Unlocks In</p>
												<p className="text-gray-900 dark:text-white font-semibold">
													{unlockCountdown}
												</p>
											</div>
										</div>
									)}
								</div>
							</CardContent>
						</Card>
					</div>
				</div>
			</div>
		</div>
	);
};