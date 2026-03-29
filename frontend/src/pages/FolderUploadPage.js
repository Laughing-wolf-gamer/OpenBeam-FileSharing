import { lazy, Suspense, useCallback, useEffect, useState, memo } from 'react';
import {
	Folder,
	Clock,
	ChevronRight,
	ChevronDown,
	Trash2,
} from 'lucide-react';
import { CardContent } from '../components/ui/Card';
import { formatBytes, generateRandomPassword } from '../utils/fileUtils';
import { useFolderUpload } from '../contexts/FolderUploadContext';
import { useNavigate} from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useSettings } from '../contexts/SettingContext';
import logger from '../utils/logger.utils';
import { CLIENT_URL, getExpiresTime } from '../config';
import SEOManager from '../hooks/SEOManager';
import { useData } from '../contexts/DataContext';
import { FaFileAlt, FaFolderOpen } from 'react-icons/fa';
import { CiTrash } from 'react-icons/ci';
import { useToast } from '../hooks/use-toast';

const NotesForm = lazy(() => import('../components/layouts/NotesForm'));
const TagInputForm = lazy(() => import('../components/layouts/TagInputForm'));
const AdvanceSettings = lazy(() => import('../components/layouts/AdvanceSettings'));
const RecentFolderCard = lazy(() => import('../components/layouts/RecentFolderCard'));
const VISIBLE_LIMIT = 5;

export const FolderUploadPage = () => {
	const{
		seoSettings
	} = useData();
	const navigate = useNavigate();
	const{
		folderTree,
		fetchRecentFolders,
		uploadFolder,
		uploads,
		clearUpload,
	} = useFolderUpload();
	const { Setting } = useSettings();
	const { user } = useAuth();
	const { toast } = useToast();
	const [progress,setProgress] = useState(0);
	const [expanded, setExpanded] = useState(() => new Set());
	const [showAll, setShowAll] = useState(() => new Set());
	

	// Memoized helpers for tree UI
	const isExpanded = useCallback((path) => expanded.has(path), [expanded]);
	const toggleExpand = useCallback((path) => {
		setExpanded(prev => {
			const s = new Set(prev);
			if (s.has(path)) s.delete(path); else s.add(path);
			return s;
		});
	}, []);
	const isShowAll = useCallback((path) => showAll.has(path), [showAll]);
	const toggleShowAll = useCallback((path) => {
		setShowAll(prev => {
			const s = new Set(prev);
			if (s.has(path)) s.delete(path); else s.add(path);
			return s;
		});
	}, []);

	const [folders, setFolders] = useState([]);
	const [maxUploadingSize,setMaxUploadingSize] = useState(Setting?.maximumUploadSizeOffline * 1024 * 1024 * 1024); // 1GB default
	const[uploadingFolder,setUploadFolder] = useState([]);
	const [isUploading, setIsUploading] = useState(false);
	const [note, setNote] = useState('');
	const [sendingEmails, setSendingEmails] = useState([]);
	const [isLocked, setIsLocked] = useState(false);
	const [unlockTime, setUnlockTime] = useState('');
	const [isEncrypted, setIsEncrypted] = useState(false);
	const [password, setPassword] = useState('');
	const [expiration, setExpiration] = useState('60m'); // days
	const [requiredAccess, setRequiredAccess] = useState(false);


	// Smart Expiry & Ephemeral
	const [deleteAfterDownload, setDeleteAfterDownload] = useState(false);
	const [deleteAfterFirstView, setDeleteAfterFirstView] = useState(false);
	const [maxAccesses, setMaxAccesses] = useState('');
	const [inactivityDays, setInactivityDays] = useState('');
	const [autoExtend, setAutoExtend] = useState(false);
	const [autoExtendThreshold, setAutoExtendThreshold] = useState(5);
	const [autoExtendBy, setAutoExtendBy] = useState('1d');

	


	const getFilesFromDataTransferItems = async (items) => {
		const traverseFileTree = (item, path = '') => {
			return new Promise((resolve) => {
				if (item.isFile) {
					item.file((file) => {
						file.fullPath = path + file.name;
						resolve([file]);
					});
				} else if (item.isDirectory) {
					const dirReader = item.createReader();
					const entries = [];

					const readEntries = () => {
						dirReader.readEntries(async (batch) => {
							if (!batch.length) {
								const promises = entries.map((entry) => traverseFileTree(entry, path + item.name + '/'));
								const nestedFiles = await Promise.all(promises);
								resolve(nestedFiles.flat());
							} else {
								entries.push(...batch);
								readEntries();
							}
						});
					};

					readEntries();
				}
			});
		};

		const entries = Array.from(items)
			.map(item => item.webkitGetAsEntry())
			.filter(entry => entry); // Filter nulls

		const filePromises = entries.map(entry => traverseFileTree(entry));
		const results = await Promise.all(filePromises);
		return results.flat();
	};

	const processFiles = (acceptedFiles) => {
		const totalSize = acceptedFiles.reduce((acc, file) => acc + file.size, 0);
		if (totalSize > maxUploadingSize) {
			toast({
				title: "Error",
				description: `Total upload size- ${formatBytes(totalSize)} exceeds the maximum allowed (${formatBytes(maxUploadingSize)}).`,
				variant: "destructive",
			});
			return;
		}

		const folderGroups = new Map();
		acceptedFiles.forEach(file => {
			const rootFolder = file.fullPath?.split('/')[0] || file.webkitRelativePath.split('/')[0];
			if (!folderGroups.has(rootFolder)) {
				folderGroups.set(rootFolder, []);
			}
			folderGroups.get(rootFolder).push(file);
		});

		const newFolders = [];
		folderGroups.forEach((files, folderName) => {
			const tree = buildFileTree(files);
			const { totalFiles, totalSize } = calculateFolderStats(tree);

			const folderStructure = {
				id: `folder_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
				name: folderName,
				totalFiles,
				totalSize,
				uploadedFiles: 0,
				uploadedSize: 0,
				status: 'pending',
				tree,
				createdAt: new Date().toISOString()
			};

			newFolders.push(folderStructure);
		});

		setFolders(prev => [...prev, ...newFolders]);
		setUploadFolder(acceptedFiles);
	};


	const buildFileTree = useCallback((files) => {
         const tree = [];
         const pathMap = new Map();

         const sortedFiles = files.sort((a, b) => a.webkitRelativePath.localeCompare(b.webkitRelativePath));

         sortedFiles.forEach((file) => {
             const pathParts = file.webkitRelativePath.split('/');
             let currentPath = '';
             let currentParent = tree;

             pathParts.forEach((part, index) => {
                 const isLast = index === pathParts.length - 1;
                 currentPath = currentPath ? `${currentPath}/${part}` : part;

                 if (!pathMap.has(currentPath)) {
                     const node = {
                         id: `node_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
                         name: part,
                         path: currentPath,
                         type: isLast ? 'file' : 'folder',
                         size: isLast ? file.size : undefined,
                         file: isLast ? file : undefined,
                         children: isLast ? undefined : [],
                         parent: index > 0 ? pathParts.slice(0, index).join('/') : undefined,
                         isExpanded: true,
                         uploadStatus: 'pending',
                         uploadProgress: 0
                     };

                     pathMap.set(currentPath, node);
                     currentParent.push(node);
                 }

                 if (!isLast) {
                     currentParent = pathMap.get(currentPath).children;
                 }
             });
         });

         return tree;
	}, []);

	const calculateFolderStats = useCallback((tree) => {
		let totalFiles = 0;
		let totalSize = 0;

		const traverse = (nodes) => {
			nodes.forEach(node => {
				if (node.type === 'file') {
					totalFiles++;
					totalSize += node.size || 0;
				} else if (node.children) {
					traverse(node.children);
				}
			});
		};

		traverse(tree);
		return { totalFiles, totalSize };
	}, []);
 
  	const handleFolderInput = (event) => {
		const acceptedFiles = Array.from(event.target.files);
		if (acceptedFiles.length === 0) return;
		const totalSize = acceptedFiles.reduce((acc, file) => acc + file.size, 0);
		if (totalSize > maxUploadingSize) {
			toast({
				title: "Error",
				description: `Total upload size exceeds the maximum allowed (${formatBytes(maxUploadingSize)}).`,
				variant: "destructive",
			});
			return;
		}

		const folderGroups = new Map();
		acceptedFiles.forEach(file => {
			const rootFolder = file.webkitRelativePath.split('/')[0];
			if (!folderGroups.has(rootFolder)) {
				folderGroups.set(rootFolder, []);
			}
			folderGroups.get(rootFolder).push(file);
		});

		const newFolders = [];
		folderGroups.forEach((files, folderName) => {
			const tree = buildFileTree(files);
			const { totalFiles, totalSize } = calculateFolderStats(tree);

			const folderStructure = {
				id: `folder_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
				name: folderName,
				totalFiles,
				totalSize,
				uploadedFiles: 0,
				uploadedSize: 0,
				status: 'pending',
				tree,
				createdAt: new Date().toISOString()
			};

			newFolders.push(folderStructure);
		});

		setFolders(prev => [...prev, ...newFolders]);
		setUploadFolder(acceptedFiles);
	};


	const toggleEncryption = useCallback(() => {
		setIsEncrypted((prev) => {
			if (!prev && !password) {
				setPassword(generateRandomPassword());
			}
			return !prev;
		});
	}, [ password]);

	const handleStartUpload = useCallback(async (guestEmail)=>{
		if (Setting?.maintainanceMode?.isInMaintainance) {
			toast({
				title: "Warning",
				description: "Uploads are disabled during maintenance. Sorry for the inconvenience.",
				variant: "warning",
			});
			return;
		}
		// Validate unlock time
		if (isLocked && unlockTime) {
			const unlockDate = new Date(unlockTime);
			const expiresAt = getExpiresTime(expiration);
			if (expiresAt.getTime() <= unlockDate.getTime()) {
				toast({
					title: "Error",
					description: "Expiration time must be later than the unlock time.",
					variant: "destructive",
				});
				return;
			}
		}

		// Emails
		const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
		if (!sendingEmails.every(e => emailRegex.test(e))) {
			toast({
				title: "Error",
				description: "Invalid email addresses",
				variant: "destructive",
			});
			return;
		}

		try {
			const options = {
				uploadedBy: user ? user.email : guestEmail,
				sendingEmail:sendingEmails > 0 ? sendingEmails : [],
				note: note.trim() || '',
				createdAt: Date.now(),
				expiresAt: expiration,
				downloadCount: 0,
				encrypted: user ? isEncrypted : false,
				password: user ? (isEncrypted ? password : '') : '',
				isLocked,
				unlockTime: user ? (isLocked ? unlockTime : null) : null,
				deleteAfterDownload: user ? deleteAfterDownload : false,
				deleteAfterFirstView: user ? deleteAfterFirstView : false,
				maxAccesses: user ? (maxAccesses ? parseInt(maxAccesses,10) : null) : null,
				inactivityDays: user ? (inactivityDays ? parseInt(inactivityDays,10) : null) : null,
				autoExtend: user ? autoExtend : false,
				autoExtendThreshold: user ? (autoExtend ? parseInt(autoExtendThreshold,10) : null) : null,
				autoExtendBy: user ? (autoExtend ? autoExtendBy : null) : null,
				requiredAccess: user ? requiredAccess : false,
			};
			uploadFolder(uploadingFolder,options,(progress)=>{
				setProgress(Math.round(progress));
			});
		} catch (error) {
			logger.error("Folder upload failed", error);
			toast({
				title: "Error",
				description: "Folder upload failed. Please try again.",
				variant: "destructive",
			});
		}
	}, [
		uploadingFolder,
		sendingEmails,
		note,
		isEncrypted,
		password,
		isLocked,
		unlockTime,
		expiration,
		toast,
		navigate,
		deleteAfterDownload,
		deleteAfterFirstView,
		maxAccesses,
		inactivityDays,
		autoExtend,
		autoExtendThreshold,
		autoExtendBy,
		Setting
	]);
	
	useEffect(()=>{
		if(uploads){
			navigate(`/folder-preview/${uploads?.folderId}`);
			clearUpload();
		}
	},[uploads])
	useEffect(() => {
		const size = user 
			? (Setting?.maximumUploadSizeRegistered ?? 1) * 1024 * 1024 * 1024 
			: (Setting?.maximumUploadSizeOffline ?? 1) * 1024 * 1024 * 1024;

		setMaxUploadingSize(size);
	}, [Setting, user]);
	useEffect(()=>{
		fetchRecentFolders?.()
	},[])
	// Remove expanded/showAll state for a path and its descendants
	const clearTreeStateForPath = useCallback((basePath) => {
		setExpanded(prev => {
			const s = new Set([...prev].filter(p => !(p === basePath || p.startsWith(basePath + '/'))));
			return s;
		});
		setShowAll(prev => {
			const s = new Set([...prev].filter(p => !(p === basePath || p.startsWith(basePath + '/'))));
			return s;
		});
	}, []);

	// Recursively remove a node by path from a tree, return new tree
	const pruneTreeByPath = (nodes, targetPath) => {
		const walk = (list) => {
			const out = [];
			for (const n of list) {
				if (n.path === targetPath) continue; // drop node
				if (n.type === 'folder' && Array.isArray(n.children) && n.children.length) {
					out.push({ ...n, children: walk(n.children) });
				} else {
					out.push(n);
				}
			}
			return out;
		};
		return walk(nodes);
	};

	// Remove files from uploading list matching a file or a folder subtree
	const filterUploadingFiles = (list, removePath, isFolder) => {
		const norm = (f) => f.fullPath || f.webkitRelativePath || '';
		if (isFolder) {
			const prefix = removePath.endsWith('/') ? removePath : `${removePath}/`;
			return list.filter(f => {
				const p = norm(f);
				return !(p === removePath || p.startsWith(prefix));
			});
		}
		return list.filter(f => (norm(f) !== removePath));
	};

	// Handle removing a node (file or folder) from a specific root folder
	const handleRemoveNode = useCallback((rootIndex, node) => {
		setFolders(prev => {
			const copy = [...prev];
			const entry = copy[rootIndex];
			if (!entry) return prev;

			// prune the node
			const isFolder = node.type === 'folder';
			const newTree = pruneTreeByPath(entry.tree, node.path);

			// clear UI state
			clearTreeStateForPath(node.path);

			// update the uploading list
			setUploadFolder(list => filterUploadingFiles(list, node.path, isFolder));

			// if tree emptied, drop the folder entry entirely
			if (!newTree || newTree.length === 0) {
				return copy.filter((_, i) => i !== rootIndex);
			}

			// recalculate stats
			const { totalFiles, totalSize } = calculateFolderStats(newTree);
			copy[rootIndex] = { ...entry, tree: newTree, totalFiles, totalSize };
			return copy;
		});
	}, [calculateFolderStats, clearTreeStateForPath]);

	// Remove an entire selected root folder entry
	const handleRemoveRootFolder = useCallback((rootIndex) => {
		setFolders(prev => {
			const copy = [...prev];
			const entry = copy[rootIndex];
			if (!entry) return prev;
			// determine root folder name from first-level folder node
			const rootNode = entry.tree?.[0];
			const rootPath = rootNode?.path || entry.name;
			// filter uploading list
			setUploadFolder(list => filterUploadingFiles(list, rootPath, true));
			// clear UI state for all under root
			if (rootPath) clearTreeStateForPath(rootPath);
			// remove entry
			return copy.filter((_, i) => i !== rootIndex);
		});
	}, [clearTreeStateForPath]);

	// Memoized lazy tree renderer
	const FileTree = memo(function FileTree({
		nodes,
		rootIndex,
		isExpanded,
		isShowAll,
		toggleExpand,
		toggleShowAll,
		handleRemoveNode,
		formatBytes,
		VISIBLE_LIMIT,
		level = 0
		}) {
		return (
			<ul className="space-y-1">
			{nodes.map((node, index) => {
				const key = node.path || `${node.name}-${index}`;

				const basePadding = `pl-${Math.min(level * 3, 10)}`;

				if (node.type === "folder") {
				const expandedNow = isExpanded(node.path);
				const children = node.children || [];
				const showAllNow = isShowAll(node.path);

				const visible = expandedNow
					? showAllNow
					? children
					: children.slice(0, VISIBLE_LIMIT)
					: [];

				const hasOverflow = children.length > VISIBLE_LIMIT;

				return (
					<li key={key}>
					<div
						className={`group flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 hover:bg-gray-100 dark:hover:bg-gray-800 transition ${basePadding}`}
					>
						{/* LEFT */}
						<button
						onClick={() => toggleExpand(node.path)}
						className="flex items-center gap-2 min-w-0"
						>
						{expandedNow ? (
							<ChevronDown className="w-4 h-4 text-gray-500" />
						) : (
							<ChevronRight className="w-4 h-4 text-gray-500" />
						)}

						<Folder className="w-4 h-4 text-blue-500 shrink-0" />

						<span className="truncate font-medium text-gray-800 dark:text-gray-200">
							{node.name}
						</span>

						<span className="hidden sm:inline text-xs text-gray-500 ml-1">
							({children.length})
						</span>
						</button>

						{/* RIGHT ACTION */}
						<button
						onClick={() => handleRemoveNode(rootIndex, node)}
						className="opacity-0 group-hover:opacity-100 transition text-red-500 hover:text-red-600"
						>
						<Trash2 className="w-4 h-4" />
						</button>
					</div>

					{/* CHILDREN */}
					{expandedNow && (
						<div className="mt-1">
						<FileTree
							nodes={visible}
							rootIndex={rootIndex}
							isExpanded={isExpanded}
							isShowAll={isShowAll}
							toggleExpand={toggleExpand}
							toggleShowAll={toggleShowAll}
							handleRemoveNode={handleRemoveNode}
							formatBytes={formatBytes}
							VISIBLE_LIMIT={VISIBLE_LIMIT}
							level={level + 1}
						/>

						{hasOverflow && (
							<button
							onClick={() => toggleShowAll(node.path)}
							className="ml-6 text-xs text-blue-500 hover:underline"
							>
							{showAllNow
								? "Show less"
								: `+${children.length - VISIBLE_LIMIT} more`}
							</button>
						)}
						</div>
					)}
					</li>
				);
				}

				// FILE UI
				return (
				<li key={key}>
					<div
					className={`group flex items-center justify-between gap-2 px-2 py-1.5 rounded-md hover:bg-gray-50 dark:hover:bg-gray-800 transition ${basePadding}`}
					>
					<div className="flex items-center gap-2 min-w-0">
						<FaFileAlt className="w-4 h-4 text-gray-400 shrink-0" />

						<span className="truncate text-sm text-gray-700 dark:text-gray-300">
						{node.name}
						</span>

						<span className="hidden sm:inline text-xs text-gray-400">
						{formatBytes(node.size)}
						</span>
					</div>

					<button
						onClick={() => handleRemoveNode(rootIndex, node)}
						className="opacity-0 group-hover:opacity-100 transition text-red-500 hover:text-red-600"
					>
						<CiTrash className="w-4 h-4" />
					</button>
					</div>
				</li>
				);
			})}
			</ul>
		);
		});

	const FolderPanel = memo(function FolderPanel({
		folder,
		index,
		handleRemoveRootFolder,
		handleRemoveNode,
		isExpanded,
		isShowAll,
		toggleExpand,
		toggleShowAll,
		VISIBLE_LIMIT
		}) {
		const progress =
			(folder.uploadedFiles / folder.totalFiles) * 100 || 0;

		return (
			<CardContent className="rounded-xl border bg-white dark:bg-gray-900 shadow-sm p-4 space-y-3">
			
			{/* Header */}
			<div className="flex items-center justify-between">
				<h3 className="font-semibold text-gray-900 dark:text-white truncate">
				{folder.name}
				</h3>

				<button
				onClick={() => handleRemoveRootFolder(index)}
				className="text-xs text-red-500 hover:text-red-600 flex items-center gap-1"
				>
				<Trash2 className="w-4 h-4" />
				</button>
			</div>

			{/* Progress */}
			<div>
				<div className="flex justify-between text-xs text-gray-500 mb-1">
				<span>{folder.uploadedFiles} uploaded</span>
				<span>{folder.totalFiles} total</span>
				</div>

				<div className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
				<div
					className="h-full bg-blue-500 transition-all duration-300"
					style={{ width: `${progress}%` }}
				/>
				</div>
			</div>

			{/* Tree */}
			<div className="max-h-[300px] overflow-auto pr-1">
				<FileTree
				nodes={folder.tree}
				rootIndex={index}
				isExpanded={isExpanded}
				isShowAll={isShowAll}
				toggleExpand={toggleExpand}
				toggleShowAll={toggleShowAll}
				handleRemoveNode={handleRemoveNode}
				formatBytes={formatBytes}
				VISIBLE_LIMIT={VISIBLE_LIMIT}
				/>
			</div>
			</CardContent>
		);
		});
 
	return (
		<div className='bg-gray-50 dark:bg-gray-900'>
			<SEOManager
				title={seoSettings?.FolderUploadPageSeo?.title || "Folder Upload – Openbeam"}
				description={
					seoSettings?.FolderUploadPageSeo?.description ||
					"Upload entire folders securely and easily with Openbeam. Enjoy fast, encrypted, and unlimited folder uploads with simple drag & drop. Perfect for teams and individuals who need reliable cloud storage and sharing."
				}
				keywords={
					seoSettings?.FolderUploadPageSeo?.keywords ||
					"folder upload, upload folders online, secure folder sharing, encrypted folder upload, cloud folder storage, drag and drop upload, bulk file upload, unlimited folder upload, private folder transfer, online folder sharing, Openbeam"
				}
				canonical={
					seoSettings?.FolderUploadPageSeo?.cannonical ||
					`${CLIENT_URL}/folder-upload`
				}
			/>
			<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				<div className="text-center mb-12">
					<h1 className="text-3xl font-extrabold text-gray-900 dark:text-white sm:text-4xl">
						Upload Folder & Share
					</h1>
					<h2 className="mt-3 max-w-2xl mx-auto text-xl text-gray-600 dark:text-gray-300">
						Securely share Folders with anyone, anywhere.
					</h2>
				</div>
				<div className='py-12 flex flex-col md:flex-row'>
					<div className="mx-auto max-w-3xl">
						<h1 className="text-3xl dark:text-white font-bold mb-4">Select Folders</h1>

						<div
							className="cursor-pointer border-2 border-dashed p-8 text-center block rounded-lg relative"
							onDrop={async (e) => {
								e.preventDefault();
								e.stopPropagation();
								const items = e.dataTransfer.items;
								if (items) {
									const files = await getFilesFromDataTransferItems(items);
									processFiles(files);
								}
							}}
							onDragOver={(e) => {
								e.preventDefault();
								e.stopPropagation();
								e.dataTransfer.dropEffect = 'copy';
							}}
						>
							<input
								type="file"
								webkitdirectory=""
								directory=""
								multiple
								onChange={(e) => processFiles(Array.from(e.target.files))}
								className="hidden cursor-pointer"
								id="folderUploadInput"
							/>
							<label htmlFor="folderUploadInput" className="cursor-pointer">
								<div className="group relative border-2 border-dashed rounded-xl p-6 sm:p-10 text-center cursor-pointer hover:border-blue-500 transition bg-white dark:bg-gray-900">
  
									<FaFolderOpen className="mx-auto h-10 w-10 text-yellow-500 mb-3 group-hover:scale-110 transition" />

									<p className="text-base sm:text-lg font-semibold text-gray-800 dark:text-white">
										Drag & Drop Folder
									</p>

									<p className="text-xs sm:text-sm text-gray-500 mt-1">
										or click to browse (structure preserved)
									</p>
								</div>
							</label>
						</div>
						{folders.map((folder, index) => (
							<FolderPanel
								key={folder.id || index}
								folder={folder}
								index={index}
								handleRemoveRootFolder={handleRemoveRootFolder}
								handleRemoveNode={handleRemoveNode}
								isExpanded={isExpanded}
								isShowAll={isShowAll}
								toggleExpand={toggleExpand}
								toggleShowAll={toggleShowAll}
								VISIBLE_LIMIT={VISIBLE_LIMIT}
							/>
						))}
						<div className="mt-6 space-y-4">
							<div>
								<label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
									Add a Message (Optional)
								</label>
								<Suspense fallback={<div className="h-24 bg-gray-100 dark:bg-gray-800 rounded-md animate-pulse" />}>
									<NotesForm onChangeNotes={setNote} />
								</Suspense>
							</div>
							<div>
								<label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
									Add Recipient Email (Optional)
								</label>
								<Suspense fallback={<div className="h-12 bg-gray-100 dark:bg-gray-800 rounded-md animate-pulse" />}>
									<TagInputForm
										isEditing
										placeholder="Add the recipient email..."
										className="w-full rounded-md border-gray-300 p-2 dark:border-gray-600 shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:focus:ring-primary-500 dark:focus:border-primary-500 "
										onChange={setSendingEmails}
									/>
								</Suspense>
							</div>

							<div className="mt-6 space-y-4">
							<div>
								<label className="flex items-center text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
									<Clock className="h-4 w-4 mr-1" />
									Set Expiration
								</label>
								<select
									value={expiration}
									onChange={(e) => setExpiration(e.target.value)}
									className="w-full border-dashed border-2 rounded-md border-gray-300 dark:border-gray-600 shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:focus:ring-primary-500 dark:focus:border-primary-500 dark:bg-gray-800 dark:text-white"
								>
									{Setting && Setting.fileExpiresTime && Setting.fileExpiresTime.map((expire, index) => {
										let locked = false;
										if (expire?.requiredLogin) {
											locked = !user;
										}
										return (
											<option disabled={locked} key={index} value={expire.value}>{expire.label} {locked && '🔒(Locked for Guest)'}</option>
										);
									})}
								</select>
							</div>
							<Suspense
								fallback={<div className="h-40 bg-gray-100 dark:bg-gray-800 rounded-md animate-pulse" />}
							>
								<AdvanceSettings
									unlockTime={unlockTime}
									setUnlockTime={setUnlockTime}
									isLocked={isLocked}
									setIsLocked={setIsLocked}
									isEncrypted={isEncrypted}
									toggleEncryption={toggleEncryption}
									password={password}
									setPassword={setPassword}
									deleteAfterDownload={deleteAfterDownload}
									setDeleteAfterDownload={setDeleteAfterDownload}
									deleteAfterFirstView={deleteAfterFirstView}
									setDeleteAfterFirstView={setDeleteAfterFirstView}
									maxAccesses={maxAccesses}
									setMaxAccesses={setMaxAccesses}
									autoExtend={autoExtend}
									setAutoExtend={setAutoExtend}
									autoExtendThreshold={autoExtendThreshold}
									setAutoExtendThreshold={setAutoExtendThreshold}
									autoExtendBy={autoExtendBy}
									setAutoExtendBy={setAutoExtendBy}
									inactivityDays={inactivityDays}
									setInactivityDays={setInactivityDays}
									handleSubmit={handleStartUpload}
									requiredAccess={requiredAccess}
									setRequiredAccess={setRequiredAccess}
									uploadType={'folder'}
									uploadingFolder={uploadingFolder}
									uploading={isUploading}
									folderUploadProgress={progress}
								/>
							</Suspense>
							</div>
						</div>
					</div>
					<Suspense
						fallback={
						<div className="md:min-w-[400px] w-full">
							<div className="rounded-2xl border border-gray-200 dark:border-gray-700 shadow-md p-4">
								<div className="h-5 w-40 bg-gray-200 dark:bg-gray-800 rounded mb-4" />
								<div className="space-y-3">
									{[...Array(5)].map((_, i) => (
										<div key={i} className="h-14 bg-gray-100 dark:bg-gray-800 rounded-lg animate-pulse" />
									))}
								</div>
							</div>
						</div>
						}
					>
					<RecentFolderCard folderTree={folderTree} />
					</Suspense>
                 </div>
             </div>
         </div>
	);
};

