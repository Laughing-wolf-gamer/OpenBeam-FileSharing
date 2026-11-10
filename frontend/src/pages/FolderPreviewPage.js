import React, { useState, useEffect, useCallback, useMemo, lazy } from 'react';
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
	Calendar,
	HardDrive,
	Clock} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { formatBytes } from '../utils/fileUtils';
import { useDispatch, useSelector } from 'react-redux';
import { clearSelectedFolder, fetchFolderById } from '../store-slice/upload-slice';
import streamSaver from 'streamsaver';
import { BASE_URL, CLIENT_URL } from '../config';
import axios from 'axios';
import logger from '../utils/logger.utils';
import { LazyLoadImage } from 'react-lazy-load-image-component';
import 'react-lazy-load-image-component/src/effects/blur.css';
import SEOManager from '../hooks/SEOManager';
import { useExpirationCountdown } from '../hooks/useExpirationCountdown';
import { useAuth } from '../contexts/AuthContext';
import { getOrigin, isBrowser } from '../utils/browser';
import { useToast } from '../hooks/use-toast';
import { useFolderUpload } from '../contexts/FolderUploadContext';
import { PasswordDecryptModal } from '../components/overlays/PasswordDecryptModal';
import axiosInstance from '../utils/axiosInstance';
import ShareQRCode from '../components/layouts/ShareQRCode';
import LoadingSpinner from '../components/overlays/LoadingSpinner';
import { ProgressBar } from '../components/ui/ProgressBar';

export const FolderPreviewPage = () => {
	const { folderId } = useParams();
	const{
		isLoading,
		selectedFolderTree,
		clearUpload
	} = useFolderUpload();
	const { toast } = useToast();
	const{user} = useAuth();
	const dispatch = useDispatch();
	const location = useLocation();
	const navigate = useNavigate();

	const [isPasswordLoading, setIsPasswordLoading] = useState(false);
	const [passwordError, setPasswordError] = useState('');
	const [isUnlocked, setIsUnlocked] = useState(false);

	const [unlockTime, setUnlockTime] = useState(null);
	const [unlockCountdown, setUnlockCountdown] = useState('');

	const [viewMode, setViewMode] = useState('tree');
	const [searchQuery, setSearchQuery] = useState('');
	const [selectedPath, setSelectedPath] = useState('');
	const [expandedNodes, setExpandedNodes] = useState(new Set());
	const [abortController, setAbortController] = useState(null);
	const [isPasswordCorrect, setIsPasswordCorrect] = useState(false);


	const from = location.state?.from?.pathname || '/folder-upload';
	const expirationText = useExpirationCountdown(selectedFolderTree?.expiresAt);
	useEffect(() => {
        if (selectedFolderTree?.isLocked && selectedFolderTree?.unlockTime) {
            const unlockDate = new Date(selectedFolderTree.unlockTime);
            setUnlockTime(unlockDate);
            let intervalId;
            const updateCountdown = () => {
                const now = new Date();
                const diff = unlockDate.getTime() - now.getTime();
                if (diff > 0) {
                    const hours = Math.floor(diff / (1000 * 60 * 60));
                    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
                    const seconds = Math.floor((diff % (1000 * 60)) / 1000);

                    setUnlockCountdown(`${hours}h ${minutes}m ${seconds}s`);
                    setIsUnlocked(false);
                } else {
                    setUnlockCountdown('Unlocked!');
                    setIsUnlocked(true);
                    clearInterval(intervalId);
                }
            };

            updateCountdown();
            intervalId = setInterval(updateCountdown, 1000);

            return () => clearInterval(intervalId);
        }
    }, [selectedFolderTree]);
	useEffect(()=>{
		if(selectedFolderTree?.encrypted && isUnlocked){
			setIsUnlocked(!selectedFolderTree?.encrypted)
			setIsPasswordCorrect(selectedFolderTree?.encrypted ? false : true);
		}
	},[selectedFolderTree]);
	logger.info('Selected folder tree:', selectedFolderTree);
	useEffect(()=>{
		dispatch(fetchFolderById(folderId));
	},[]);
	useEffect(()=>{
		if(selectedFolderTree){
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
			toast({
				title: "Success",
				description: "Folder link copied to clipboard.",
				variant: "success",
			});
		}).catch(err => {
			logger.error('Failed to copy: ', err);
		});
	};
	
	const [downloadProgress, setDownloadProgress] = useState(0);
	const [isDownloading, setIsDownloading] = useState(false);


	const cancelDownload = () => {

		if (abortController) {

			abortController.abort();

			setAbortController(null);

			setIsDownloading(false);

			setDownloadProgress(0);
		}
	};
	const handleDownloadAll = async () => {

		if (!isBrowser) return;

		if (!selectedFolderTree?.folderId)
			return;

		const controller =
			new AbortController();

		setAbortController(controller);

		setIsDownloading(true);
		setDownloadProgress(0);

		try {

			const fileName =
				selectedFolderTree.zipFilename ||
				`${selectedFolderTree.folderId}.zip`;

			const url =
				`${BASE_URL}/downloads/folders/zip-stream/${selectedFolderTree.folderId}`;

			const response =
				await fetch(url, {
					signal: controller.signal,
					headers: localStorage.getItem('token') ? { Authorization: `Bearer ${localStorage.getItem('token')}` } : {},
				});

			if (!response.ok) {
				throw new Error(
					`Download failed: ${response.status}`
				);
			}

			if (!response.body)
				throw new Error(
					"No response body"
				);

			const fileStream =
				streamSaver.createWriteStream(
					fileName
				);

			const writer =
				fileStream.getWriter();

			const reader =
				response.body.getReader();

			let received = 0;

			const total =
				Number(
					response.headers.get(
						"content-length"
					)
				) || 0;

			while (true) {

				const { done, value } =
					await reader.read();

				if (done) break;

				await writer.write(value);

				received += value.length;

				if (total) {

					setDownloadProgress(
						Math.floor(
							(received / total) * 100
						)
					);

				} else {

					setDownloadProgress(
						null
					);

				}
			}

			await writer.close();

			setDownloadProgress(100);
			const finalResponse = await axiosInstance.post(`${BASE_URL}/downloads/folder/mark-complete/${folderId}`);
			if(finalResponse?.data?.deleted){
				toast({
					title: "Download Complete",
					description: "Your download has completed and the file has been removed from the server.",
					variant: "success",
				})
				clearUpload?.();
			}
		} catch (err) {

			if (err.name === "AbortError") {

				logger.info(
					"Download cancelled"
				);

			} else {

				logger.error(
					"Download failed",
					err
				);

				toast({
					title: "Error",
					description:
						err.message,
					variant:
						"destructive",
				});
			}
		} finally {

			setTimeout(
				() =>
					setIsDownloading(false),
				1000
			);

			setTimeout(
				() =>
					setDownloadProgress(0),
				2000
			);
			dispatch(fetchFolderById(folderId));
		}
	};
	const handleDownFileByFolderId = async (fileId) => {
		if(!isBrowser) return;
		try {
			const res = await fetch(
				`${BASE_URL}/downloads/folders/download-by-id/${folderId}/${fileId}`,
				{ headers: localStorage.getItem('token') ? { Authorization: `Bearer ${localStorage.getItem('token')}` } : {} }

			);

			// Get filename from headers or fallback
			const contentDisposition = res.headers.get('content-disposition');
			let filename = 'downloaded_file';
			if (contentDisposition) {
				const match = contentDisposition.match(/filename="?([^"]+)"?/);
				if (match?.[1]) filename = match[1];
			}

			// Create Blob and download
			const blob = await res.blob();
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
			toast({
				title: "Error",
				description: "Download failed.",
				variant: "destructive",
			});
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

	const filteredNodes = useMemo(() => {
		if (!selectedFolderTree) return [];
		const allNodes = flattenTree(selectedFolderTree.tree);
		return searchQuery
		? allNodes.filter(node => 
			node.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
				node.path.toLowerCase().includes(searchQuery.toLowerCase())
			)
		: allNodes;
	}, [selectedFolderTree, searchQuery]);

	

	useEffect(() => {
		const handleBeforeUnload = (e) => {
			cancelDownload();
			if(selectedFolderTree){
				dispatch(clearSelectedFolder())
			}
		};

		window.addEventListener("beforeunload", handleBeforeUnload);
		return () => window.removeEventListener("beforeunload", handleBeforeUnload);
	}, [selectedFolderTree]);



	const unlockFiles = useCallback(async (password) => {
        if (!selectedFolderTree || !selectedFolderTree.encrypted || isPasswordCorrect) return;
		if(!password){
			setPasswordError('Password cannot be empty');
			return;
		}
		setIsPasswordLoading(true);
		try {
        	const response = await axiosInstance.post(`${BASE_URL}/downloads/folder/decrypt/${folderId}`,{password});
			if(response?.data?.unlocked){
				setIsPasswordCorrect(true);
				toast({
					title: "Success",
					description: "File unlocked successfully!",
					variant: "success",
				});
			}else{
				toast({
					title: "Warning",
					description: response?.data?.message || "Failed to unlock file. Please check your password.",
					variant: "destructive",
				});
			}
		} catch (error) {
			logger.error('Unlock file error:', error);
			toast({
				title: "Error",
				description: error?.response?.data?.message || "Failed to decrypt file",
				variant: "destructive",
			});
			dispatch(clearSelectedFolder())
		}finally{
			setIsPasswordLoading(false);
		}
    }, [toast,selectedFolderTree,axiosInstance]);
	const formatHtmlWithImageResize = (html) => {
        const container = document.createElement('div');
        container.innerHTML = html;
        const images = container.querySelectorAll('img');
        images.forEach(img => {
            img.style.maxWidth = '200px';
            img.style.height = 'auto';
        });
        return container.innerHTML;
    }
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
					<Button onClick={() => {
						clearUpload?.()
						navigate(from,{replace:true})
					}}>
						Back
					</Button>
				</div>
			</div>
		);
	}

	return (
		<div className='bg-gray-50 dark:bg-gray-900'>
			<SEOManager
				pageType='download'
				title={`${selectedFolderTree?.name || "Folder Preview"} – Openbeam`}
				description={selectedFolderTree?.notes || "Preview and manage uploaded folders securely with Openbeam. Organize files, control access, and share folders with end-to-end encryption."}
				keywords="folder preview, uploaded folders, secure folder sharing, encrypted file management, Openbeam, file organization"
				canonical={`${CLIENT_URL}/folder-preview/${selectedFolderTree?.folderId}`}
			/>
			{(!isPasswordCorrect && selectedFolderTree?.encrypted) ? (
				<PasswordDecryptModal
					onSubmit={unlockFiles}
					isLoading={isPasswordLoading}
					error={passwordError}
				/>
			):(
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
								<h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
									{selectedFolderTree?.name}
								</h2>
								<p className="text-lg text-gray-600 dark:text-gray-400 mb-4">
									<div dangerouslySetInnerHTML={{ __html: formatHtmlWithImageResize(selectedFolderTree?.notes) }} />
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
										disabled={isDownloading}
									>
										{isDownloading ? 'Downloading...' : 'Download All'}
									</Button>
									{isDownloading && (
										<div className="mt-2">
											<ProgressBar value={downloadProgress} />
										</div>
									)}
									<Button
										onClick ={()=> copyToClipboard(`${window.location.origin}/folder-preview/${selectedFolderTree.folderId}`)}
										variant="outline"
										leftIcon={<Share2 className="h-5 w-5" />}
									>
										Share Folder
									</Button>
								</div>
							</div>
						</div>
					</div>

					<Card className="mb-8">
						<CardHeader>
							<CardTitle>File Type Distribution</CardTitle>
						</CardHeader>
						<CardContent>
							{
								selectedFolderTree && (
									<ShareQRCode
										shareUrl={`${getOrigin()}/folder-preview/${selectedFolderTree?.folderId}`}
										shareText="Share this folder with others by scanning the QR code below"
										fileName={`Folder_${selectedFolderTree?.name || folderId}`}
										lable ="Scan to Share Folder"
										className="my-3"
									/>
								)
							}
							{
								selectedFolderTree?.note && (
									<div className="mb-4 p-4 bg-yellow-50 dark:bg-yellow-900/20 border-l-4 rounded">
										<label className="text-sm font-medium text-yellow-800 dark:text-yellow-200">
											Note from the uploader:
										</label>
										<div className="mb-4" dangerouslySetInnerHTML={{ __html: formatHtmlWithImageResize(selectedFolderTree.note) }} />
									</div>
								)
							}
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

									{viewMode === "tree" ? (

										<div className="
											max-h-[70vh]
											overflow-y-auto
											pr-1
										">
											{selectedFolderTree?.tree?.map(
												(node) => renderTreeNode(node)
											)}
										</div>

									) : viewMode === "grid" ? (

										<div
											className="
												grid
												grid-cols-2
												sm:grid-cols-3
												md:grid-cols-4
												lg:grid-cols-5
												xl:grid-cols-6
												gap-3
												sm:gap-4
											"
										>

											{filteredNodes.map((node) => {

												const Icon =
													getFileIcon(
														node.mimeType,
														node.type
													);

												return (

													<motion.div
														key={node.path}
														layout
														initial={{ opacity: 0 }}
														animate={{ opacity: 1 }}
														transition={{
															duration: 0.15
														}}
														onClick={() =>
															selectNode(node.path)
														}
														className="
															group
															bg-gray-50
															dark:bg-gray-800
															rounded-lg
															p-3
															sm:p-4
															hover:bg-gray-100
															dark:hover:bg-gray-700
															cursor-pointer
															transition
															shadow-sm
															hover:shadow-md
														"
													>

														<div className="text-center">

															{node.thumbnail ? (

																<LazyLoadImage
																	src={node.thumbnail}
																	alt={node.name}
																	effect="blur"
																	className="
																		w-14
																		h-14
																		sm:w-16
																		sm:h-16
																		object-cover
																		rounded
																		mx-auto
																		mb-2
																	"
																/>

															) : (

																<Icon
																	className={`
																		mx-auto
																		mb-2
																		h-12
																		w-12
																		sm:h-14
																		sm:w-14
																		transition
																		${
																			node.type ===
																			"folder"
																				? "text-blue-500"
																				: "text-gray-500"
																		}
																	`}
																/>

															)}

															<p className="
																text-xs
																sm:text-sm
																font-medium
																truncate
															">
																{node.name}
															</p>

															{node.size && (

																<p className="
																	text-[11px]
																	sm:text-xs
																	text-gray-500
																	mt-1
																">
																	{formatBytes(
																		node.size
																	)}
																</p>

															)}

														</div>

													</motion.div>

												);

											})}

										</div>

									) : (

										<div className="space-y-1">

											{filteredNodes.map((node) => {

												const Icon =
													getFileIcon(
														node.mimeType,
														node.type
													);

												return (

													<motion.div
														key={node.path}
														layout
														initial={{ opacity: 0 }}
														animate={{ opacity: 1 }}
														transition={{
															duration: 0.12
														}}
														onClick={() =>
															selectNode(node.path)
														}
														className="
															flex
															items-center
															p-2
															sm:p-3
															hover:bg-gray-50
															dark:hover:bg-gray-800
															rounded-lg
															cursor-pointer
															transition
														"
													>

														<Icon
															className={`
																h-5
																w-5
																sm:h-6
																sm:w-6
																mr-3
																${
																	node.type ===
																	"folder"
																		? "text-blue-500"
																		: "text-gray-500"
																}
															`}
														/>

														<div className="
															flex-1
															min-w-0
														">

															<p className="
																text-sm
																font-medium
																truncate
															">
																{node.name}
															</p>

															<p className="
																text-xs
																text-gray-500
																truncate
															">
																{node.path}
															</p>

														</div>

														{node.size && (

															<span className="
																hidden
																sm:block
																text-sm
																text-gray-500
																mr-4
															">
																{formatBytes(
																	node.size
																)}
															</span>

														)}

														<div className="
															flex
															space-x-1
															opacity-80
															group-hover:opacity-100
														">

															<Button
																variant="ghost"
																size="sm"
															>
																<Eye className="h-4 w-4" />
															</Button>

															<Button
																variant="ghost"
																size="sm"
															>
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
			)}

		</div>
	);
};
