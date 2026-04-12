import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import TurnstilWidget from '../components/auth/TurnstilWidget';
import { formatBytes, generateRandomPassword } from '../utils/fileUtils';
import { useFolderUpload } from '../contexts/FolderUploadContext';
import { useNavigate} from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useSettings } from '../contexts/SettingContext';
import logger from '../utils/logger.utils';
import { CLIENT_URL, getExpiresTime } from '../config';
import SEOManager from '../hooks/SEOManager';
import { useData } from '../contexts/DataContext';
import { FaClock, FaFileAlt, FaQrcode } from 'react-icons/fa';
import { useToast } from '../hooks/use-toast';
import FolderSkeleton from '../components/folder-upload/FolderSkeleton';
import TextAreaSkeleton from '../components/folder-upload/TextAreaSkeleton';
import AdvanceSkeleton from '../components/folder-upload/AdvanceSkeleton';
const QuickNavButton = lazy(() => import('../components/common/QuickNavButton'));
const UploadLoadingOverlay = lazy(() => import('../components/layouts/UploadLoadingOverlay'));
const FolderPanel = lazy(() => import('../components/folder-upload/FolderPanel'));
const FolderDropZone = lazy(() => import('../components/folder-upload/FolderDropZone'));
const NotesForm = lazy(() => import('../components/layouts/NotesForm'));
const TagInputForm = lazy(() => import('../components/layouts/TagInputForm'));
const AdvanceSettings = lazy(() => import('../components/layouts/AdvanceSettings'));
const RecentFolderCard = lazy(() => import('../components/layouts/RecentFolderCard'));
const VISIBLE_LIMIT = 5;
const SKELETON_ITEMS = Array.from({ length: 5 });

export const FolderUploadPage = () => {
	const{
		seoSettings
	} = useData();
	const navigate = useNavigate();
	const{
		Elapsed, 
		Speed,
		folderTree,
		fetchRecentFolders,
		uploadFolder,
		uploads,
		clearUpload,
		uploading,
	} = useFolderUpload();
	const { Setting } = useSettings();
	const { user } = useAuth();
	const { toast } = useToast();
	const [progress,setProgress] = useState(0);
	const[isFullLoading,setIsFullLoading] = useState(false);
	const [expanded, setExpanded] = useState(() => new Set());
	const [showAll, setShowAll] = useState(() => new Set());

	// Human verification state (from AdvanceSettings)
	const [isHuman, setIsHuman] = useState(false);
	const [verifyError, setVerifyError] = useState('');
	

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
			.filter(entry => entry);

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
		if (!isHuman) {
			setVerifyError('Please verify you are human before uploading.');
			toast({
				title: 'Verification Required',
				description: 'Please complete the human verification (CAPTCHA) before uploading.',
				variant: 'destructive',
			});
			return;
		}
		setVerifyError('');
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
		setIsFullLoading(true);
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
		}finally{
			setIsFullLoading(false);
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
	const renderedFolders = useMemo(() => {
		return folders.map((folder, index) => (
			<FolderPanel
				key={folder.id}
				folder={folder}
				index={index}
				handleRemoveRootFolder={
					handleRemoveRootFolder
				}
				handleRemoveNode={handleRemoveNode}
				isExpanded={isExpanded}
				isShowAll={isShowAll}
				toggleExpand={toggleExpand}
				toggleShowAll={toggleShowAll}
				VISIBLE_LIMIT={VISIBLE_LIMIT}
			/>
		));
	}, [
		folders,
		handleRemoveRootFolder,
		handleRemoveNode,
		isExpanded,
		isShowAll,
		toggleExpand,
		toggleShowAll,
		VISIBLE_LIMIT,
	]);
	
	return (
		<div className="bg-gray-50 dark:bg-gray-900">
			<SEOManager
				title={
					seoSettings?.FolderUploadPageSeo?.title ||
					"Folder Upload – Openbeam"
				}
				description={
					seoSettings?.FolderUploadPageSeo
						?.description ||
					"Upload entire folders securely and easily with Openbeam."
				}
				keywords={
					seoSettings?.FolderUploadPageSeo
						?.keywords
					}
				canonical={`${CLIENT_URL}/folder-upload`}
			/>

			<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				{/* Header */}

				<div className="text-center mb-12">
					<h2 className="text-3xl font-extrabold text-gray-900 dark:text-white sm:text-4xl">
						Upload Folder & Share
					</h2>

					<h4 className="mt-3 max-w-2xl mx-auto text-xl text-gray-600 dark:text-gray-300">
						Securely share folders with anyone,
						anywhere.
					</h4>
				</div>
				<div className="py-12 flex flex-col relative md:flex-row gap-8">
					<main className="mx-auto max-w-3xl w-full">
						<h2 className="text-3xl dark:text-white font-bold mb-4">
							Select Folders
						</h2>
						<UploadLoadingOverlay
							Elapsed={Elapsed}
							Speed={Speed}
							uploading={uploading}
							totalProgress={progress}
							isFullLoading={isFullLoading}
						/>
						<FolderDropZone
							processFiles={processFiles}
							getFilesFromDataTransferItems={
								getFilesFromDataTransferItems
							}
						/>

						{/* Folder list */}

						<Suspense fallback={<FolderSkeleton />}>
							{renderedFolders}
						</Suspense>

						{/* Message */}

						<section className="mt-6 space-y-4">
							<label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
								Add a Message (Optional)
							</label>

							<Suspense
								fallback={<TextAreaSkeleton />}
							>
								<NotesForm
									onChangeNotes={setNote}
								/>
							</Suspense>
						</section>

						{/* Email */}

						<section>
							<label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
								Add Recipient Email (Optional)
							</label>

							<Suspense
								fallback={<TextAreaSkeleton />}
							>
								<TagInputForm
									isEditing
									placeholder="Add the recipient email..."
									onChange={setSendingEmails}
								/>
							</Suspense>
						</section>

						{/* Expiration */}

						<section>
							<label className="flex items-center text-sm font-medium text-gray-700 dark:text-gray-300">
								<FaClock className="h-4 w-4 mr-1" />
								Set Expiration
							</label>

							<select
								value={expiration}
								onChange={(e) =>
									setExpiration(e.target.value)
								}
								className="w-full border-dashed border-2 rounded-md"
							>
								{Setting?.fileExpiresTime?.map(
									(expire, index) => {
										const locked =
										expire.requiredLogin &&
										!user;

										return (
											<option
												key={index}
												disabled={locked}
												value={expire.value}
											>
												{expire.label}
												{locked &&
												"(Locked for Guest)"}
											</option>
										);
									}
								)}
							</select>
						</section>

						{/* Advanced */}

						<Suspense
							fallback={<AdvanceSkeleton />}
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
								handleHumanVerify={setIsHuman}
							/>
						</Suspense>
					</main>

					{/* RIGHT SIDE */}

					<aside className="md:min-w-[400px] sticky self-start top-10 w-full">
						<Suspense
							fallback={
								<div className="rounded-2xl border p-4">
									<div className="space-y-3">
										{SKELETON_ITEMS.map(
											(_, i) => (
												<div
												key={i}
												className="h-14 bg-gray-100 dark:bg-gray-800 rounded-lg animate-pulse"
												/>
											)
										)}
									</div>
								</div>
							}
						>
							<RecentFolderCard
								folderTree={folderTree}
							/>
						</Suspense>
						<QuickNavButton
							quickNavItems={[
								{
									title: "File Upload",
									description: "Uploads files",
									icon: <FaFileAlt className="h-4 w-4 sm:h-5 sm:w-5" />,
									link: "/upload",
									bgColor: "bg-primary-100 text-primary-600 group-hover:bg-primary-600 group-hover:text-white"
								},
								{
									title: "WebCam Share",
									description: "Share Files via webcam feed",
									icon: <FaQrcode className="h-4 w-4 sm:h-5 sm:w-5" />,
									link: "/?qr=true",
									bgColor: "bg-pink-100 text-blue-600 group-hover:bg-green-600 group-hover:text-white"
								}
							]}
						/>
					</aside>
				</div>
			</div>
		</div>
	);
};

