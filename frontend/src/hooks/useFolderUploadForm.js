import { useState, useCallback, useEffect } from 'react';
import { arrayMove } from '@dnd-kit/sortable';
import { formatBytes, generateFolderId, generateRandomPassword } from '../utils/fileUtils';
import { useFolderUpload } from '../contexts/FolderUploadContext';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useSettings } from '../contexts/SettingContext';
import { getExpiresTime } from '../config';
import logger from '../utils/logger.utils';
import { useToast } from '../hooks/use-toast';

export function useFolderUploadForm() {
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
		Elapsed, 
		Speed,
		uploading,
	} = useFolderUpload();
	const [folders, setFolders] = useState([]);
	const [uploadingFolder, setUploadFolder] = useState([]);
	const [maxUploadingSize, setMaxUploadingSize] = useState(
		(user ? Setting?.maximumUploadSizeRegistered : Setting?.maximumUploadSizeOffline)
		? (user ? Setting.maximumUploadSizeRegistered : Setting.maximumUploadSizeOffline) * 1024 * 1024 * 1024
		: 1 * 1024 * 1024 * 1024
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
	const [deleteAfterDownload, setDeleteAfterDownload] = useState(false);
	const [maxAccesses, setMaxAccesses] = useState('');
	const [inactivityDays, setInactivityDays] = useState('');
	const [autoExtend, setAutoExtend] = useState(false);
	const [autoExtendThreshold, setAutoExtendThreshold] = useState(5);
	const [autoExtendBy, setAutoExtendBy] = useState('1d');
	const [expanded, setExpanded] = useState(() => new Set());
	const [showAll, setShowAll] = useState(() => new Set());
	const [isHuman, setIsHuman] = useState(false);
	const[isUploading, setIsUploading] = useState(false);
	const [verifyError, setVerifyError] = useState('');
	const[isFullLoading,setIsFullLoading] = useState(false);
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
		const sortedFiles = files.sort((a, b) => (a.relativePath || a.webkitRelativePath || a.fullPath || '').localeCompare(b.relativePath || b.webkitRelativePath || b.fullPath || ''));
		sortedFiles.forEach((file) => {
			const rawPath = file.relativePath || file.webkitRelativePath || file.fullPath || file.name;
			const pathParts = rawPath.split('/');
			let currentPath = '';
			let currentParent = tree;
			pathParts.forEach((part, index) => {
				const isLast = index === pathParts.length - 1;
				currentPath = currentPath ? `${currentPath}/${part}` : part;
				if (!pathMap.has(currentPath)) {
					const parentPath = index > 0 ? pathParts.slice(0, index).join('/') : undefined;
					const parentId = parentPath ? pathMap.get(parentPath)?.id : undefined;
					const node = {
						id: generateFolderId(),
						name: part,
						path: currentPath,
						type: isLast ? 'file' : 'folder',
						size: isLast ? file.size : undefined,
						file: isLast ? file : undefined,
						children: isLast ? undefined : [],
						parent: parentPath,
						parentId,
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
		acceptedFiles.forEach((file) => {
			file.relativePath = file.relativePath || file.webkitRelativePath || file.fullPath || file.name;
		});
		const totalSize = acceptedFiles.reduce((acc, file) => acc + file.size, 0);
		if (totalSize > maxUploadingSize) {
			toast({
				title: 'Error',
				description: `Total upload size (${formatBytes(totalSize)}) exceeds the maximum allowed (${formatBytes(maxUploadingSize)}).`,
				variant: 'destructive',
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
				id: generateFolderId(),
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
		const norm = (f) => f.relativePath || f.fullPath || f.webkitRelativePath || '';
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

	const findNodeById = useCallback((nodes, id) => {
		const walk = (list) => {
			for (const n of list) {
				if (n?.id === id) return n;
				if (n?.type === 'folder' && Array.isArray(n.children)) {
					const found = walk(n.children);
					if (found) return found;
				}
			}
			return null;
		};
		return walk(nodes);
	}, []);

	const findNodeIndexInParent = useCallback((nodes, id) => {
		const walk = (list, parentId = null) => {
			for (let i = 0; i < list.length; i++) {
				const n = list[i];
				if (n?.id === id) {
					return { parentId, index: i };
				}
				if (n?.type === 'folder' && Array.isArray(n.children)) {
					const res = walk(n.children, n.id);
					if (res) return res;
				}
			}
			return null;
		};
		return walk(nodes, null);
	}, []);

	const rebaseSubtreePaths = useCallback((node, newParentPath, newParentId) => {
		const nextPath = newParentPath ? `${newParentPath}/${node.name}` : node.name;
		const next = {
			...node,
			path: nextPath,
			parent: newParentPath || undefined,
			parentId: newParentId || undefined,
		};

		if (next.type === 'file' && next.file) {
			next.file.relativePath = nextPath;
			next.file.fullPath = nextPath;
		}

		if (next.type === 'folder' && Array.isArray(next.children)) {
			next.children = next.children.map((child) => rebaseSubtreePaths(child, nextPath, next.id));
		}

		return next;
	}, []);

	const treeContainsId = useCallback((node, id) => {
		if (!node) return false;
		if (node.id === id) return true;
		if (node.type === 'folder' && Array.isArray(node.children)) {
			return node.children.some((c) => treeContainsId(c, id));
		}
		return false;
	}, []);

	const removeNodeById = useCallback((nodes, id) => {
		let removed = null;
		let removedParentId = null;
		const walk = (list, parentId) => {
			const out = [];
			for (const n of list) {
				if (n?.id === id) {
					removed = n;
					removedParentId = parentId;
					continue;
				}
				if (n?.type === 'folder' && Array.isArray(n.children) && n.children.length) {
					const nextChildren = walk(n.children, n.id);
					if (nextChildren !== n.children) out.push({ ...n, children: nextChildren });
					else out.push(n);
				} else {
					out.push(n);
				}
			}
			return out;
		};

		const nextTree = walk(nodes, null);
		return { tree: nextTree, removed, removedParentId };
	}, []);

	const insertNodeIntoParent = useCallback((nodes, parentId, index, node) => {
		const insertIntoList = (list) => {
			const safeIndex = Math.max(0, Math.min(index ?? list.length, list.length));
			return [...list.slice(0, safeIndex), node, ...list.slice(safeIndex)];
		};

		if (!parentId) return insertIntoList(nodes);

		let changed = false;
		const walk = (list) =>
			list.map((n) => {
				if (n?.type !== 'folder' || !Array.isArray(n.children)) return n;
				if (n.id === parentId) {
					changed = true;
					return { ...n, children: insertIntoList(n.children) };
				}
				const nextChildren = walk(n.children);
				if (nextChildren !== n.children) {
					changed = true;
					return { ...n, children: nextChildren };
				}
				return n;
			});

		const next = walk(nodes);
		return changed ? next : nodes;
	}, []);

	const flattenTreeFilePaths = useCallback((nodes) => {
		const out = [];
		const walk = (list) => {
			list.forEach((n) => {
				if (!n) return;
				if (n.type === 'file') {
					if (n.path) out.push(n.path);
					return;
				}
				if (n.type === 'folder' && Array.isArray(n.children)) {
					walk(n.children);
				}
			});
		};
		walk(nodes);
		return out;
	}, []);

	const reorderTreeByParentPath = useCallback((nodes, parentPath, activeId, overId) => {
		const reorderList = (list) => {
			const oldIndex = list.findIndex((n) => n?.id === activeId);
			const newIndex = list.findIndex((n) => n?.id === overId);
			if (oldIndex < 0 || newIndex < 0 || oldIndex === newIndex) return list;
			return arrayMove(list, oldIndex, newIndex);
		};

		if (!parentPath) {
			const reordered = reorderList(nodes);
			return reordered === nodes ? nodes : reordered;
		}

		let changed = false;
		const walk = (list) =>
			list.map((n) => {
				if (n?.type !== 'folder' || !Array.isArray(n.children)) return n;

				if (n.path === parentPath) {
					const nextChildren = reorderList(n.children);
					if (nextChildren !== n.children) changed = true;
					return nextChildren === n.children ? n : { ...n, children: nextChildren };
				}

				const nextChildren = walk(n.children);
				if (nextChildren !== n.children) {
					changed = true;
					return { ...n, children: nextChildren };
				}
				return n;
			});

		const next = walk(nodes);
		return changed ? next : nodes;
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
	}, [clearTreeStateForPath, filterUploadingFiles, setFolders]);

	const handleReorderNode = useCallback((rootIndex, activeId, overId) => {
		if (!activeId || !overId || activeId === overId) return;

		setFolders((prev) => {
			const copy = [...prev];
			const entry = copy[rootIndex];
			if (!entry?.tree) return prev;

			const activeNode = findNodeById(entry.tree, activeId);
			const overNode = findNodeById(entry.tree, overId);
			if (!activeNode || !overNode) return prev;

			// Prevent moving the top-level root node (usually the folder name)
			if (!activeNode.parentId && !activeNode.parent) return prev;

			const activePos = findNodeIndexInParent(entry.tree, activeId);
			const overPos = findNodeIndexInParent(entry.tree, overId);
			if (!activePos || !overPos) return prev;

			const sourceParentId = activePos.parentId;
			let destinationParentId = overPos.parentId;
			let destinationIndex = overPos.index;

			// If dropping on a folder from a different container, interpret as "move into that folder"
			if (overNode.type === 'folder' && sourceParentId !== overPos.parentId) {
				destinationParentId = overNode.id;
				destinationIndex = (overNode.children || []).length;
			}

			// Moving a folder into itself/descendant is not allowed
			if (activeNode.type === 'folder') {
				const destinationFolder = destinationParentId ? findNodeById(entry.tree, destinationParentId) : null;
				if (destinationFolder && treeContainsId(activeNode, destinationFolder.id)) return prev;
			}

			let nextTree = entry.tree;

			if (sourceParentId === destinationParentId) {
				// Reorder within the same parent list
				const parentPath = activeNode.parent || null;
				nextTree = reorderTreeByParentPath(entry.tree, parentPath, activeId, overId);
			} else {
				// Move between parents
				const { tree: removedTree, removed } = removeNodeById(entry.tree, activeId);
				if (!removed) return prev;

				const destinationFolder = destinationParentId ? findNodeById(removedTree, destinationParentId) : null;
				if (destinationParentId && !destinationFolder) return prev;
				const destinationPath = destinationFolder?.path || null;

				// Prevent duplicate names inside destination
				const destinationChildren = destinationFolder?.children || (destinationParentId ? [] : removedTree);
				if (Array.isArray(destinationChildren)) {
					const hasDuplicate = destinationChildren.some((c) => c?.name === removed.name && c?.type === removed.type);
					if (hasDuplicate) return prev;
				}

				const rebased = rebaseSubtreePaths(removed, destinationPath, destinationParentId);
				nextTree = insertNodeIntoParent(removedTree, destinationParentId, destinationIndex, rebased);

				// Clean expanded/showAll state for the old path to avoid stale toggles
				clearTreeStateForPath(removed.path);
			}

			if (nextTree === entry.tree) return prev;

			const rootNode = nextTree?.[0];
			const rootPath = rootNode?.path || entry.name;
			const orderedPaths = flattenTreeFilePaths(nextTree);
			const orderMap = new Map(orderedPaths.map((p, i) => [p, i]));

			setUploadFolder((prevFiles) => {
				const norm = (f) => f?.relativePath || f?.fullPath || f?.webkitRelativePath || '';
				const prefix = rootPath ? (rootPath.endsWith('/') ? rootPath : `${rootPath}/`) : '';
				const belongsToRoot = (f) => {
					const p = norm(f);
					if (!rootPath) return false;
					return p === rootPath || p.startsWith(prefix);
				};

				const inRoot = prevFiles.filter(belongsToRoot);
				const sortedInRoot = [...inRoot].sort((a, b) => {
					const ai = orderMap.get(norm(a));
					const bi = orderMap.get(norm(b));
					return (ai ?? Number.MAX_SAFE_INTEGER) - (bi ?? Number.MAX_SAFE_INTEGER);
				});

				let i = 0;
				return prevFiles.map((f) => (belongsToRoot(f) ? sortedInRoot[i++] : f));
			});

			const { totalFiles, totalSize } = calculateFolderStats(nextTree);
			copy[rootIndex] = { ...entry, tree: nextTree, totalFiles, totalSize };
			return copy;
		});
	}, [
		calculateFolderStats,
		clearTreeStateForPath,
		findNodeById,
		findNodeIndexInParent,
		flattenTreeFilePaths,
		insertNodeIntoParent,
		rebaseSubtreePaths,
		reorderTreeByParentPath,
		removeNodeById,
		treeContainsId,
	]);

	const toggleEncryption = useCallback(() => {
		setIsEncrypted(prev => {
			if (!prev && !password) setPassword(generateRandomPassword());
			return !prev;
		});
	}, [password]);

	const handleStartUpload = useCallback(async (guestEmail) => {
		if(!isHuman){
			toast({
				title: 'Error',
				description: 'Please complete the human verification.',
				variant: 'destructive',
			});
			return;
		}
		if (!uploadingFolder.length) {
			toast({
				title: 'Info',
				description: 'Please select a folder first.',
				variant: 'info',
			});
			return;
		}
		if (isLocked && unlockTime) {
			const unlockDate = new Date(unlockTime);
			const expiresAt = getExpiresTime(expiration);
			if (expiresAt.getTime() <= unlockDate.getTime()) {
				toast({
				title: 'Error',
				description: 'Expiration time must be later than the unlock time.',
				variant: 'destructive',
				});
				return;
			}
		}
		const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
			if (!sendingEmails.every(e => emailRegex.test(e))) {
			toast({
				title: 'Error',
				description: 'Invalid email addresses',
				variant: 'destructive',
			});
			return;
		}
		setIsFullLoading(true);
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
				maxAccesses: user ? (maxAccesses ? parseInt(maxAccesses, 10) : null) : null,
				inactivityDays: user ? (inactivityDays ? parseInt(inactivityDays, 10) : null) : null,
				autoExtend: user ? autoExtend : false,
				autoExtendThreshold: user ? (autoExtend ? parseInt(autoExtendThreshold, 10) : null) : null,
				autoExtendBy: user ? (autoExtend ? autoExtendBy : null) : null,
				requiredAccess: user ? requiredAccess : false,
			};
			setIsUploading(true);
			uploadFolder(uploadingFolder, options, (p) => {
				setProgress(Math.round(p));
			});
		} catch (error) {
			logger.error('Folder upload failed', error);
			toast({
				title: 'Error',
				description: 'Folder upload failed. Please try again.',
				variant: 'destructive',
			});
		}finally{
			setIsFullLoading(false);
			setIsUploading(false);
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
		maxAccesses,
		inactivityDays,
		autoExtend,
		autoExtendThreshold,
		autoExtendBy,
		requiredAccess,
		toast,
		isHuman,
		setIsHuman,
		isFullLoading,
		setIsFullLoading
	]);

	return {
		folders,
		setFolders,
		uploadingFolder,
		setUploadFolder,
		maxUploadingSize,
		setMaxUploadingSize,
		progress,
		setProgress,
		note,
		setNote,
		sendingEmails,
		setSendingEmails,
		isLocked,
		setIsLocked,
		unlockTime,
		setUnlockTime,
		isEncrypted,
		setIsEncrypted,
		password,
		setPassword,
		expiration,
		setExpiration,
		requiredAccess,
		setRequiredAccess,
		deleteAfterDownload,
		setDeleteAfterDownload,
		maxAccesses,
		setMaxAccesses,
		inactivityDays,
		setInactivityDays,
		autoExtend,
		setAutoExtend,
		autoExtendThreshold,
		setAutoExtendThreshold,
		autoExtendBy,
		setAutoExtendBy,
		expanded,
		setExpanded,
		showAll,
		setShowAll,
		VISIBLE_LIMIT,
		isExpanded,
		toggleExpand,
		isShowAll,
		toggleShowAll,
		getFilesFromDataTransferItems,
		buildFileTree,
		calculateFolderStats,
		processFiles,
		handleFolderInput,
		clearTreeStateForPath,
		filterUploadingFiles,
		pruneTreeByPath,
		handleRemoveNode,
		handleRemoveRootFolder,
		handleReorderNode,
		toggleEncryption,
		handleStartUpload,
		folderTree,
		fetchRecentFolders,
		uploadFolder,
		uploads,
		clearUpload,
		Setting,
		isFullLoading,
		isHuman,
		setIsHuman,
		isUploading,
		verifyError,
		Elapsed, 
		Speed,
		uploading,
	};
}
