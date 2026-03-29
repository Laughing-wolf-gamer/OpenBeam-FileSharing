import React, { lazy, Suspense, useCallback, useEffect, useMemo, useState, memo } from 'react';
import {
  FolderOpen,
  File as FileIcon,
  Folder,
  Clock,
  ChevronRight,
  ChevronDown,
  Trash2,
} from 'lucide-react';
import { CardContent } from '../ui/Card';
import { formatBytes, generateRandomPassword } from '../../utils/fileUtils';
import { useFolderUpload } from '../../contexts/FolderUploadContext';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useSettings } from '../../contexts/SettingContext';
import { getExpiresTime } from '../../config';
import logger from '../../utils/logger.utils';
import { useToast } from '../../hooks/use-toast';

const NotesForm = lazy(() => import('./NotesForm'));
const TagInputForm = lazy(() => import('./TagInputForm'));
const AdvanceSettings = lazy(() => import('./AdvanceSettings'));

const SimpleFolderUploader = () => {
	const navigate = useNavigate();
	const { Setting } = useSettings();
	const { user } = useAuth();
	const { toast } = useToast();

	const {
		folderTree,
		fetchRecentFolders,
		uploadFolder,
		uploads,
		clearUpload,
	} = useFolderUpload();

	const [folders, setFolders] = useState([]);
	const [uploadingFolder, setUploadFolder] = useState([]);
	const [maxUploadingSize, setMaxUploadingSize] = useState(
		(user ? Setting?.maximumUploadSizeRegistered : Setting?.maximumUploadSizeOffline) ? 
		(user ? Setting.maximumUploadSizeRegistered : Setting.maximumUploadSizeOffline) * 1024 * 1024 * 1024 : 1 * 1024 * 1024 * 1024
	);

	const [progress, setProgress] = useState(0);
	const [note, setNote] = useState('');
	const [sendingEmails, setSendingEmails] = useState([]);
	const [isLocked, setIsLocked] = useState(false);
	const [unlockTime, setUnlockTime] = useState('');
	const [isEncrypted, setIsEncrypted] = useState(false);
	const [password, setPassword] = useState('');
	const [expiration, setExpiration] = useState(user?.fileSettings?.defaultExpiry || '60m');
	const [requiredAccess, setRequiredAccess] = useState(false);

	// Smart Expiry & Ephemeral
	const [deleteAfterDownload, setDeleteAfterDownload] = useState(false);
	const [deleteAfterFirstView, setDeleteAfterFirstView] = useState(false);
	const [maxAccesses, setMaxAccesses] = useState('');
	const [inactivityDays, setInactivityDays] = useState('');
	const [autoExtend, setAutoExtend] = useState(false);
	const [autoExtendThreshold, setAutoExtendThreshold] = useState(5);
	const [autoExtendBy, setAutoExtendBy] = useState('1d');

	// UI: tree expand/show more
	const [expanded, setExpanded] = useState(() => new Set());
	const [showAll, setShowAll] = useState(() => new Set());
	const VISIBLE_LIMIT = 5;

	useEffect(() => {
		const size = (user ? (Setting?.maximumUploadSizeRegistered ?? 1) : (Setting?.maximumUploadSizeOffline ?? 1)) * 1024 * 1024 * 1024;
		setMaxUploadingSize(size);
	}, [Setting, user]);

	useEffect(() => {
		fetchRecentFolders?.();
	}, []);

	useEffect(() => {
		if (uploads) {
			navigate(`/folder-preview/${uploads?.folderId}`);
			clearUpload?.();
		}
	}, [uploads, navigate, clearUpload]);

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

	// Folder DnD helpers
	const getFilesFromDataTransferItems = useCallback(async (items) => {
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
		.map(item => item.webkitGetAsEntry && item.webkitGetAsEntry())
		.filter(entry => entry);
		const filePromises = entries.map(entry => traverseFileTree(entry));
		const results = await Promise.all(filePromises);
		return results.flat();
	}, []);

	const buildFileTree = useCallback((files) => {
		const tree = [];
		const pathMap = new Map();
		const sortedFiles = files.sort((a, b) => (a.webkitRelativePath || a.fullPath || '').localeCompare(b.webkitRelativePath || b.fullPath || ''));

		sortedFiles.forEach((file) => {
			const rawPath = file.webkitRelativePath || file.fullPath || file.name;
			const pathParts = rawPath.split('/');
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
				if (!isLast) currentParent = pathMap.get(currentPath).children;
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

	const processFiles = useCallback((acceptedFiles) => {
		const totalSize = acceptedFiles.reduce((acc, file) => acc + file.size, 0);
		if (totalSize > maxUploadingSize) {
			toast({
				title: 'Error',
				description: `Total upload size (${formatBytes(totalSize)}) exceeds the maximum allowed (${formatBytes(maxUploadingSize)}).`,
				variant: 'error',
			});
			return;
		}

		const folderGroups = new Map();
		acceptedFiles.forEach(file => {
		const rootFolder = (file.fullPath?.split('/')[0]) || (file.webkitRelativePath?.split('/')[0]) || 'root';
		if (!folderGroups.has(rootFolder)) folderGroups.set(rootFolder, []);
			folderGroups.get(rootFolder).push(file);
		});

		const newFolders = [];
		folderGroups.forEach((files, folderName) => {
			const tree = buildFileTree(files);
			const { totalFiles, totalSize } = calculateFolderStats(tree);
			newFolders.push({
				id: `folder_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
				name: folderName,
				totalFiles,
				totalSize,
				uploadedFiles: 0,
				uploadedSize: 0,
				status: 'pending',
				tree,
				createdAt: new Date().toISOString()
			});
		});

		setFolders(prev => [...prev, ...newFolders]);
		setUploadFolder(prev => [...prev, ...acceptedFiles]);
	}, [buildFileTree, calculateFolderStats, maxUploadingSize, toast]);

	const handleFolderInput = useCallback((event) => {
		const acceptedFiles = Array.from(event.target.files || []);
		if (!acceptedFiles.length) return;
		processFiles(acceptedFiles);
	}, [processFiles]);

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

	const filterUploadingFiles = useCallback((list, removePath, isFolder) => {
		const norm = (f) => f.fullPath || f.webkitRelativePath || '';
		if (isFolder) {
			const prefix = removePath.endsWith('/') ? removePath : `${removePath}/`;
			return list.filter(f => {
				const p = norm(f);
				return !(p === removePath || p.startsWith(prefix));
			});
		}
		return list.filter(f => (norm(f) !== removePath));
	}, []);

	const pruneTreeByPath = useCallback((nodes, targetPath) => {
		const walk = (list) => {
			const out = [];
			for (const n of list) {
					if (n.path === targetPath) continue;
					if (n.type === 'folder' && Array.isArray(n.children) && n.children.length) {
					out.push({ ...n, children: walk(n.children) });
				} else {
					out.push(n);
				}
			}
			return out;
		};
		return walk(nodes);
	}, []);

	const handleRemoveNode = useCallback((rootIndex, node) => {
		setFolders(prev => {
			const copy = [...prev];
			const entry = copy[rootIndex];
			if (!entry) return prev;

			const isFolder = node.type === 'folder';
			const newTree = pruneTreeByPath(entry.tree, node.path);

			clearTreeStateForPath(node.path);
			setUploadFolder(list => filterUploadingFiles(list, node.path, isFolder));

			if (!newTree || newTree.length === 0) {
				return copy.filter((_, i) => i !== rootIndex);
			}
			const { totalFiles, totalSize } = calculateFolderStats(newTree);
			copy[rootIndex] = { ...entry, tree: newTree, totalFiles, totalSize };
			return copy;
		});
	}, [calculateFolderStats, clearTreeStateForPath, filterUploadingFiles, pruneTreeByPath]);

	const handleRemoveRootFolder = useCallback((rootIndex) => {
		setFolders(prev => {
			const copy = [...prev];
			const entry = copy[rootIndex];
			if (!entry) return prev;
			const rootNode = entry.tree?.[0];
			const rootPath = rootNode?.path || entry.name;
			setUploadFolder(list => filterUploadingFiles(list, rootPath, true));
			if (rootPath) clearTreeStateForPath(rootPath);
			return copy.filter((_, i) => i !== rootIndex);
		});
	}, [clearTreeStateForPath, filterUploadingFiles]);

	const toggleEncryption = useCallback(() => {
		setIsEncrypted(prev => {
			if (!prev && !password) setPassword(generateRandomPassword());
			return !prev;
		});
	}, [password]);

	const handleStartUpload = useCallback(async (guestEmail) => {
		if (!uploadingFolder.length) {
			toast({
				title: 'Info',
				description: 'Please select a folder first.',
				variant: 'info',
			});
			return;
		}

		// Validate unlock vs expiration
		if (isLocked && unlockTime) {
			const unlockDate = new Date(unlockTime);
			const expiresAt = getExpiresTime(expiration);
			if (expiresAt.getTime() <= unlockDate.getTime()) {
				toast({
					title: 'Error',
					description: 'Expiration time must be later than the unlock time.',
					variant: 'error',
				});
				return;
			}
		}

		// Emails validation
		const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
		if (!sendingEmails.every(e => emailRegex.test(e))) {
			toast({
				title: 'Error',
				description: 'Invalid email addresses',
				variant: 'error',
			});
			return;
		}

		try {
			const options = {
				uploadedBy: user ? user.email : guestEmail,
				sendingEmail: sendingEmails.length > 0 ? sendingEmails : [],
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
				maxAccesses: user ? (maxAccesses ? parseInt(maxAccesses, 10) : null) : null,
				inactivityDays: user ? (inactivityDays ? parseInt(inactivityDays, 10) : null) : null,
				autoExtend: user ? autoExtend : false,
				autoExtendThreshold: user ? (autoExtend ? parseInt(autoExtendThreshold, 10) : null) : null,
				autoExtendBy: user ? (autoExtend ? autoExtendBy : null) : null,
				requiredAccess: user ? requiredAccess : false,
			};

			uploadFolder(uploadingFolder, options, (p) => {
				setProgress(Math.round(p));
			});
		} catch (error) {
			logger.error('Folder upload failed', error);
			toast({
				title: 'Error',
				description: 'Folder upload failed. Please try again.',
				variant: 'error',
			});
		}
	}, [
		uploadFolder,
		uploadingFolder,
		sendingEmails,
		note,
		user,
		isEncrypted,
		password,
		isLocked,
		unlockTime,
		expiration,
		deleteAfterDownload,
		deleteAfterFirstView,
		maxAccesses,
		inactivityDays,
		autoExtend,
		autoExtendThreshold,
		autoExtendBy,
		requiredAccess,
		toast
	]);

	// Inner FileTree component (memoized)
	const FileTree = memo(function FileTree({
		nodes,
		rootIndex,
		isExpanded,
		isShowAll,
		toggleExpand,
		toggleShowAll,
		handleRemoveNode,
		VISIBLE_LIMIT
	}) {
		return (
			<ul className="ml-4 border-l border-gray-300">
				{nodes.map((node, index) => {
					const key = node.path || `${node.name}-${index}`;
					if (node.type === 'folder') {
						const expandedNow = isExpanded(node.path);
						const children = node.children || [];
						const showAllNow = isShowAll(node.path);
						const visible = expandedNow ? (showAllNow ? children : children.slice(0, VISIBLE_LIMIT)) : [];
						const hasOverflow = children.length > VISIBLE_LIMIT;
						return (
							<li key={key} className="py-1 pl-2 relative">
								<button
									type="button"
									onClick={() => toggleExpand(node.path)}
									className="flex items-center gap-2 font-semibold text-blue-700 hover:text-blue-800"
								>
									{expandedNow ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
									<Folder className="w-4 h-4" />
									<span>{node.name}</span>
									<span className="text-xs text-gray-500 ml-1">
										{children.length} item{children.length !== 1 ? 's' : ''}
									</span>
								</button>
								<button
									type="button"
									title="Remove folder"
									onClick={() => handleRemoveNode(rootIndex, node)}
									className="ml-2 inline-flex items-center gap-1 text-xs text-red-600 hover:text-red-700"
								>
									<Trash2 className="w-3 h-3" /> Del
								</button>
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
											// formatBytes={formatBytes}
											VISIBLE_LIMIT={VISIBLE_LIMIT}
										/>
										{hasOverflow && (
											<button
												type="button"
												onClick={() => toggleShowAll(node.path)}
												className="mt-1 ml-6 text-xs text-gray-600 hover:text-gray-800 underline"
											>
												{showAllNow ? 'Show less' : `Show more (${children.length - VISIBLE_LIMIT} more)`}
											</button>
										)}
									</div>
								)}
							</li>
						);
					}
					// file
					return (
						<li key={key} className="py-1 pl-2 relative">
							<div className="flex items-center gap-1 text-sm text-gray-700">
								<FileIcon className="w-4 h-4 text-gray-600" />
								<span className="truncate">{node.name}</span>
								<span className="text-xs text-gray-500 ml-1">• {formatBytes(node.size)}</span>
								<button
									type="button"
									title="Remove file"
									onClick={() => handleRemoveNode(rootIndex, node)}
									className="ml-2 inline-flex items-center gap-1 text-xs text-red-600 hover:text-red-700"
								>
									<Trash2 className="w-3 h-3" /> Del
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
		const pct = useMemo(() => {
		if (!folder.totalFiles) return 0;
			return Math.min(100, Math.round((folder.uploadedFiles / folder.totalFiles) * 100));
		}, [folder.totalFiles, folder.uploadedFiles]);

		return (
			<CardContent>
				<div className="flex items-center justify-between mb-1">
				<div className="font-semibold">{folder.name}</div>
					<button
						type="button"
						title="Remove entire folder selection"
						onClick={() => handleRemoveRootFolder(index)}
						className="inline-flex items-center gap-1 text-xs text-red-600 hover:text-red-700"
					>
						<Trash2 className="w-3 h-3" /> Remove folder
					</button>
				</div>
				<div className="mb-2 text-sm text-gray-600">
					{folder.uploadedFiles} of {folder.totalFiles} uploaded • {formatBytes(folder.totalSize)}
				</div>
				<div className="w-full bg-gray-200 rounded-full h-2 mb-3">
					<div className="bg-blue-500 h-2 rounded-full" style={{ width: `${pct}%` }} />
				</div>
				<FileTree
					nodes={folder.tree}
					rootIndex={index}
					isExpanded={isExpanded}
					isShowAll={isShowAll}
					toggleExpand={toggleExpand}
					toggleShowAll={toggleShowAll}
					handleRemoveNode={handleRemoveNode}
					VISIBLE_LIMIT={VISIBLE_LIMIT}
				/>
			</CardContent>
		);
	});

	return (
		<div className="rounded-xl relative border p-4 max-w-5xl mx-auto bg-white dark:bg-gray-800 overflow-hidden max-h-[60vh] overflow-y-auto">
			{/* Drop area */}
			<div
				className={`
					group cursor-pointer border-2 border-dashed p-10 sm:p-12 text-center rounded-2xl
					transition-all duration-300 relative
					bg-white/40 dark:bg-white/5 backdrop-blur-md
					border-gray-300 dark:border-gray-600
					hover:border-green-500 hover:bg-green-50/40 dark:hover:bg-green-500/10
					hover:shadow-lg hover:shadow-green-500/20
					${folders.length === 0 ? '' : 'hidden'}
				`}
				onClick={() => document.getElementById("simpleFolderUploadInput").click()}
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
					onChange={handleFolderInput}
					className="hidden"
					id="simpleFolderUploadInput"
				/>

				<div className="flex flex-col items-center gap-3 pointer-events-none">
					<FolderOpen className="h-14 w-14 text-green-500 group-hover:scale-110 transition-transform duration-300" />

					<p className="text-xl font-semibold dark:text-white tracking-wide">
						Click or Drag & Drop a Folder
					</p>

					<p className="text-sm text-gray-500 dark:text-gray-400">
						Folder structure will be preserved
					</p>
				</div>
			</div>


			<div className={`${folders.length > 0 ? '' : 'hidden'}`}>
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

					{/* Recipients */}
					<div>
						<label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
							Add Recipient Email (Optional)
						</label>
						<Suspense fallback={<div className="h-12 bg-gray-100 dark:bg-gray-800 rounded-md animate-pulse" />}>
							<TagInputForm
								isEditing
								placeholder="Add the recipient email..."
								className="w-full rounded-md border-gray-300 p-2 dark:border-gray-600 shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:focus:ring-primary-500 dark:focus:border-primary-500"
								onChange={setSendingEmails}
							/>
						</Suspense>
					</div>

					{/* Expiration + Advanced */}
					<div className="space-y-4">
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
								{Setting?.fileExpiresTime?.map((expire, index) => {
									const locked = expire?.requiredLogin && !user;
									return (
										<option disabled={locked} key={index} value={expire.value}>
											{expire.label} {locked && '(Locked for Guest)'}
										</option>
									);
								})}
							</select>
						</div>

						<Suspense fallback={<div className="h-40 bg-gray-100 dark:bg-gray-800 rounded-md animate-pulse" />}>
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
								uploadType="folder"
								uploadingFolder={uploadingFolder}
								uploading={false}
								folderUploadProgress={progress}
							/>
						</Suspense>
					</div>
				</div>
			</div>

		</div>
	);
};

export default SimpleFolderUploader;